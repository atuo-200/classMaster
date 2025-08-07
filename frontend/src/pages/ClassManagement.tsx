import React, { useState, useEffect } from 'react';
import { Card, Button, Table, Modal, Input, message, Space, Upload } from 'antd';
import { PlusOutlined, DownloadOutlined, UploadOutlined, DeleteOutlined, TeamOutlined, TrophyOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { classApi } from '../services/api';

interface Class {
  id: number;
  name: string;
  created_at: string;
  student_count: number;
}

const ClassManagement: React.FC = () => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [className, setClassName] = useState('');
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [secretKey, setSecretKey] = useState('');
  const [classToDelete, setClassToDelete] = useState<Class | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const response = await classApi.getClasses();
      setClasses(response.data);
    } catch (error) {
      message.error('获取班级列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClass = async () => {
    if (!className.trim()) {
      message.error('请输入班级名称');
      return;
    }

    try {
      await classApi.createClass(className);
      message.success('班级创建成功');
      setModalVisible(false);
      setClassName('');
      fetchClasses();
    } catch (error) {
      message.error('创建班级失败');
    }
  };

  const handleDeleteClass = async (classItem: Class) => {
    setClassToDelete(classItem);
    setDeleteModalVisible(true);
  };

  const confirmDeleteClass = async () => {
    if (!secretKey.trim()) {
      message.error('请输入密钥');
      return;
    }

    if (!classToDelete) return;

    try {
      await classApi.deleteClass(classToDelete.id, secretKey);
      message.success('班级删除成功');
      setDeleteModalVisible(false);
      setSecretKey('');
      setClassToDelete(null);
      fetchClasses();
    } catch (error: any) {
      if (error.response?.status === 401) {
        message.error('密钥验证失败，请检查密钥是否正确');
      } else {
        message.error('删除班级失败');
      }
    }
  };

  const handleDownloadTemplate = async (classId: number) => {
    try {
      const response = await classApi.downloadTemplate(classId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `班级名单模板.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      message.error('下载模板失败');
    }
  };

  const handleImportStudents = async (classId: number, file: File) => {
    try {
      const response = await classApi.importStudents(classId, file);
      message.success(response.data.message);
      fetchClasses();
    } catch (error) {
      message.error('导入学生失败');
    }
  };

  const columns = [
    {
      title: '班级名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '学生人数',
      dataIndex: 'student_count',
      key: 'student_count',
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text: string) => new Date(text).toLocaleDateString(),
    },
    {
      title: '操作',
      key: 'action',
      render: (_:any, record: Class) => (
        <Space>
          <Button
            type="primary"
            icon={<TeamOutlined />}
            onClick={() => navigate(`/class/${record.id}`)}
          >
            学生管理
          </Button>
          <Button
            icon={<TrophyOutlined />}
            onClick={() => navigate(`/leaderboard/${record.id}`)}
          >
            排行榜
          </Button>
          <Button
            icon={<DownloadOutlined />}
            onClick={() => handleDownloadTemplate(record.id)}
          >
            下载模板
          </Button>
          <Upload
            accept=".xlsx,.xls"
            showUploadList={false}
            beforeUpload={(file) => {
              handleImportStudents(record.id, file);
              return false;
            }}
          >
            <Button icon={<UploadOutlined />}>导入学生</Button>
          </Upload>
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDeleteClass(record)}
          >
            删除
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card
        title="班级管理"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setModalVisible(true)}
          >
            创建班级
          </Button>
        }
      >
        <Table
          columns={columns}
          dataSource={classes}
          rowKey="id"
          loading={loading}
          pagination={false}
        />
      </Card>

      <Modal
        title="创建班级"
        open={modalVisible}
        onOk={handleCreateClass}
        onCancel={() => {
          setModalVisible(false);
          setClassName('');
        }}
      >
        <Input
          placeholder="请输入班级名称"
          value={className}
          onChange={(e) => setClassName(e.target.value)}
          onPressEnter={handleCreateClass}
        />
      </Modal>

      <Modal
        title="删除班级确认"
        open={deleteModalVisible}
        onOk={confirmDeleteClass}
        onCancel={() => {
          setDeleteModalVisible(false);
          setSecretKey('');
          setClassToDelete(null);
        }}
        okText="确认删除"
        cancelText="取消"
      >
        <p>您确定要删除班级 "{classToDelete?.name}" 吗？</p>
        <p style={{ color: 'red' }}>此操作将删除该班级的所有学生数据，且不可恢复！</p>
        <Input.Password
          placeholder="请输入密钥以确认删除"
          value={secretKey}
          onChange={(e) => setSecretKey(e.target.value)}
          onPressEnter={confirmDeleteClass}
          style={{ marginTop: 16 }}
        />
      </Modal>
    </div>
  );
};

export default ClassManagement; 