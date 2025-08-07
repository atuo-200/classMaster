import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Space,
  Popconfirm,
  message,
  Card,
  Tag,
  Typography,
  ColorPicker,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { rankApi } from '../services/api';

const { Title } = Typography;
const { TextArea } = Input;

interface Rank {
  id: number;
  name: string;
  min_points: number;
  max_points: number;
  description: string;
  color: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

interface RankFormData {
  name: string;
  min_points: number;
  max_points: number;
  description: string;
  color: string;
  sort_order: number;
}

const RankManagement: React.FC = () => {
  const [ranks, setRanks] = useState<Rank[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRank, setEditingRank] = useState<Rank | null>(null);
  const [form] = Form.useForm();

  const fetchRanks = async () => {
    setLoading(true);
    try {
      const response = await rankApi.getRanks();
      setRanks(response.data);
    } catch (error) {
      message.error('获取段位列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRanks();
  }, []);

  const handleAdd = () => {
    setEditingRank(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: Rank) => {
    setEditingRank(record);
    form.setFieldsValue({
      name: record.name,
      min_points: record.min_points,
      max_points: record.max_points,
      description: record.description,
      color: record.color || '#1890ff',
      sort_order: record.sort_order,
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await rankApi.deleteRank(id);
      message.success('段位删除成功');
      fetchRanks();
    } catch (error) {
      message.error('删除段位失败');
    }
  };

  const handleSubmit = async (values: RankFormData) => {
    try {
      // 处理颜色值，确保是字符串格式
      let colorValue = values.color;
      if (typeof colorValue === 'object' && colorValue !== null) {
        // 如果是ColorPicker对象，提取颜色值
        if ('toHexString' in colorValue) {
          colorValue = (colorValue as any).toHexString();
        } else if ('metaColor' in colorValue) {
          // 处理antd ColorPicker的复杂对象格式
          const metaColor = (colorValue as any).metaColor;
          if (metaColor && typeof metaColor === 'object') {
            const { r, g, b, a } = metaColor;
            if (a === 1) {
              colorValue = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
            } else {
              colorValue = `rgba(${r}, ${g}, ${b}, ${a})`;
            }
          }
        }
      }

      if (editingRank) {
        await rankApi.updateRank(editingRank.id, {
          name: values.name,
          min_points: values.min_points,
          max_points: values.max_points,
          description: values.description,
          color: colorValue,
          sort_order: values.sort_order,
        });
        message.success('段位更新成功');
      } else {
        await rankApi.createRank({
          name: values.name,
          min_points: values.min_points,
          max_points: values.max_points,
          description: values.description,
          color: colorValue,
          sort_order: values.sort_order,
        });
        message.success('段位创建成功');
      }
      
      setModalVisible(false);
      fetchRanks();
    } catch (error: any) {
      message.error(error.response?.data?.error || '操作失败');
    }
  };

  const columns = [
    {
      title: '段位名称',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: Rank) => (
        <Tag color={record.color} style={{ fontSize: '14px', padding: '4px 8px' }}>
          {name}
        </Tag>
      ),
    },
    {
      title: '积分区间',
      key: 'points_range',
      render: (record: Rank) => (
        <span>
          {record.min_points} ~ {record.max_points}
        </span>
      ),
    },
    {
      title: '段位描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '排序',
      dataIndex: 'sort_order',
      key: 'sort_order',
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => new Date(date).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Rank) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个段位吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Title level={3} style={{ margin: 0 }}>段位管理</Title>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            添加段位
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={ranks}
          rowKey="id"
          loading={loading}
          pagination={{
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 个段位`,
          }}
        />
      </Card>

      <Modal
        title={editingRank ? '编辑段位' : '添加段位'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            color: '#1890ff',
            sort_order: 0,
          }}
        >
          <Form.Item
            name="name"
            label="段位名称"
            rules={[{ required: true, message: '请输入段位名称' }]}
          >
            <Input placeholder="请输入段位名称" />
          </Form.Item>

          <Form.Item
            name="description"
            label="段位描述"
          >
            <TextArea rows={3} placeholder="请输入段位描述（可选）" />
          </Form.Item>

          <Form.Item
            name="color"
            label="段位颜色"
            rules={[{ required: true, message: '请选择段位颜色' }]}
          >
            <ColorPicker />
          </Form.Item>

          <Form.Item
            name="sort_order"
            label="排序顺序"
            rules={[{ required: true, message: '请输入排序顺序' }]}
          >
            <InputNumber
              min={0}
              placeholder="数字越大排序越靠前"
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Form.Item
            name="min_points"
            label="最低积分"
            rules={[{ required: true, message: '请输入最低积分' }]}
          >
            <InputNumber
              min={0}
              placeholder="请输入最低积分"
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Form.Item
            name="max_points"
            label="最高积分"
            rules={[{ required: true, message: '请输入最高积分' }]}
          >
            <InputNumber
              min={0}
              placeholder="请输入最高积分"
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                {editingRank ? '更新' : '创建'}
              </Button>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default RankManagement; 