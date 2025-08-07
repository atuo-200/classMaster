import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Modal, Input, InputNumber, message, Space, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { exchangeApi } from '../services/api';

interface ExchangeItem {
  id: number;
  name: string;
  description: string;
  coins_required: number;
  created_at: string;
}

const ExchangeSettings: React.FC = () => {
  const [items, setItems] = useState<ExchangeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<ExchangeItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    coins_required: 1,
  });

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const response = await exchangeApi.getItems();
      setItems(response.data);
    } catch (error) {
      message.error('获取兑换项目失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      description: '',
      coins_required: 1,
    });
    setModalVisible(true);
  };

  const handleEdit = (item: ExchangeItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description,
      coins_required: item.coins_required,
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await exchangeApi.deleteItem(id);
      message.success('删除成功');
      fetchItems();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      message.error('请输入项目名称');
      return;
    }

    if (formData.coins_required <= 0) {
      message.error('所需兑换币必须大于0');
      return;
    }

    try {
      if (editingItem) {
        await exchangeApi.updateItem(editingItem.id, formData);
        message.success('更新成功');
      } else {
        await exchangeApi.createItem(formData);
        message.success('创建成功');
      }
      setModalVisible(false);
      setEditingItem(null);
      setFormData({
        name: '',
        description: '',
        coins_required: 1,
      });
      fetchItems();
    } catch (error) {
      message.error(editingItem ? '更新失败' : '创建失败');
    }
  };

  const columns = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      render: (text: string) => text || '-',
    },
    {
      title: '所需兑换币',
      dataIndex: 'coins_required',
      key: 'coins_required',
      render: (coins: number) => (
        <Tag color="blue">{coins}</Tag>
      ),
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
      render: (_:any, record: ExchangeItem) => (
        <Space>
          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record.id)}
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
        title="兑换设置"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleCreate}
          >
            添加兑换项目
          </Button>
        }
      >
        <Table
          columns={columns}
          dataSource={items}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
          }}
        />
      </Card>

      <Modal
        title={editingItem ? '编辑兑换项目' : '添加兑换项目'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => {
          setModalVisible(false);
          setEditingItem(null);
          setFormData({
            name: '',
            description: '',
            coins_required: 1,
          });
        }}
      >
        <div style={{ marginBottom: 16 }}>
          <label>项目名称：</label>
          <Input
            placeholder="请输入项目名称"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label>描述：</label>
          <Input.TextArea
            placeholder="请输入项目描述（可选）"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
          />
        </div>
        <div>
          <label>所需兑换币：</label>
          <InputNumber
            min={1}
            value={formData.coins_required}
            onChange={(value) => setFormData({ ...formData, coins_required: value || 1 })}
            style={{ width: '100%' }}
          />
        </div>
      </Modal>
    </div>
  );
};

export default ExchangeSettings; 