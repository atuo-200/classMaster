import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Popconfirm,
  message,
  Card,
  Tag,
  Typography,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { pointRuleApi } from '../services/api';

const { Title } = Typography;
const { Option } = Select;

interface PointRule {
  id: number;
  name: string;
  points_change: number;
  rule_type: 'add' | 'subtract';
  is_active: boolean;
  created_at: string;
}

interface PointRuleFormData {
  name: string;
  points_change: number;
  rule_type: 'add' | 'subtract';
}

const PointRules: React.FC = () => {
  const [rules, setRules] = useState<PointRule[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRule, setEditingRule] = useState<PointRule | null>(null);
  const [form] = Form.useForm();

  const fetchRules = async () => {
    setLoading(true);
    try {
      const response = await pointRuleApi.getRules();
      setRules(response.data);
    } catch (error) {
      message.error('获取规则列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleAdd = () => {
    setEditingRule(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: PointRule) => {
    setEditingRule(record);
    form.setFieldsValue({
      name: record.name,
      points_change: Math.abs(record.points_change),
      rule_type: record.rule_type,
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await pointRuleApi.deleteRule(id);
      message.success('规则删除成功');
      fetchRules();
    } catch (error) {
      message.error('删除规则失败');
    }
  };

  const handleSubmit = async (values: PointRuleFormData) => {
    try {
      const pointsChange = values.rule_type === 'add' ? values.points_change : -values.points_change;
      
      if (editingRule) {
        await pointRuleApi.updateRule(editingRule.id, {
          name: values.name,
          points_change: pointsChange,
          rule_type: values.rule_type,
        });
        message.success('规则更新成功');
      } else {
        await pointRuleApi.createRule({
          name: values.name,
          points_change: pointsChange,
          rule_type: values.rule_type,
        });
        message.success('规则创建成功');
      }
      
      setModalVisible(false);
      fetchRules();
    } catch (error: any) {
      message.error(error.response?.data?.error || '操作失败');
    }
  };

  const columns = [
    {
      title: '规则名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '规则类型',
      dataIndex: 'rule_type',
      key: 'rule_type',
      render: (ruleType: string) => (
        <Tag color={ruleType === 'add' ? 'green' : 'red'}>
          {ruleType === 'add' ? '加分' : '扣分'}
        </Tag>
      ),
    },
    {
      title: '分值变化',
      dataIndex: 'points_change',
      key: 'points_change',
      render: (pointsChange: number) => (
        <span style={{ color: pointsChange > 0 ? '#52c41a' : '#ff4d4f' }}>
          {pointsChange > 0 ? '+' : ''}{pointsChange}
        </span>
      ),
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
      render: (_: any, record: PointRule) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个规则吗？"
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
          <Title level={3} style={{ margin: 0 }}>加/扣分规则管理</Title>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            添加规则
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={rules}
          rowKey="id"
          loading={loading}
          pagination={{
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条规则`,
          }}
        />
      </Card>

      <Modal
        title={editingRule ? '编辑规则' : '添加规则'}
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
            rule_type: 'add',
            points_change: 1,
          }}
        >
          <Form.Item
            name="name"
            label="规则名称"
            rules={[{ required: true, message: '请输入规则名称' }]}
          >
            <Input placeholder="请输入规则名称" />
          </Form.Item>

          <Form.Item
            name="rule_type"
            label="规则类型"
            rules={[{ required: true, message: '请选择规则类型' }]}
          >
            <Select placeholder="请选择规则类型">
              <Option value="add">加分</Option>
              <Option value="subtract">扣分</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="points_change"
            label="分值"
            rules={[{ required: true, message: '请输入分值' }]}
          >
            <InputNumber
              min={1}
              placeholder="请输入分值"
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                {editingRule ? '更新' : '创建'}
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

export default PointRules; 