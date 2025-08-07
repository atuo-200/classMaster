import React, { useState, useEffect } from 'react';
import { Card, Button, Modal, Input, message, Space, Tag, Statistic, Row, Col, List, Select } from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import { PlusOutlined, MinusOutlined, GiftOutlined, TrophyOutlined, UserOutlined, DeleteOutlined } from '@ant-design/icons';
import { classApi, studentApi, exchangeApi, pointRuleApi } from '../services/api';

interface Student {
  id: number;
  name: string;
  student_id: string;
  points: number;
  exchange_coins: number;
  created_at: string;
  rank?: {
    id: number;
    name: string;
    color: string;
    description: string;
  };
}

interface ExchangeItem {
  id: number;
  name: string;
  description: string;
  coins_required: number;
  created_at: string;
}

interface PointRule {
  id: number;
  name: string;
  points_change: number;
  rule_type: 'add' | 'subtract';
  is_active: boolean;
  created_at: string;
}

const StudentManagement: React.FC = () => {
  const { classId } = useParams<{ classId: string }>();
  const [students, setStudents] = useState<Student[]>([]);
  const [exchangeItems, setExchangeItems] = useState<ExchangeItem[]>([]);
  const [pointRules, setPointRules] = useState<PointRule[]>([]);
  const [loading, setLoading] = useState(false);
  const [operationModalVisible, setOperationModalVisible] = useState(false);
  const [exchangeModalVisible, setExchangeModalVisible] = useState(false);
  const [addStudentModalVisible, setAddStudentModalVisible] = useState(false);
  const [deleteStudentModalVisible, setDeleteStudentModalVisible] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [operationType, setOperationType] = useState<'add' | 'subtract' | 'exchange'>('add');
  const [description, setDescription] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentId, setNewStudentId] = useState('');
  const [studentToDelete, setStudentToDelete] = useState<number | null>(null);
  const navigate = useNavigate();

  //组件挂载时获取学生数据和兑换项目数据
  useEffect(() => {
    if (classId) {
      fetchStudents();
      fetchExchangeItems();
      fetchPointRules();
    }
  }, [classId]);

  const fetchStudents = async () => {
    if (!classId) return;
    
    setLoading(true);
    try {
      const response = await classApi.getStudents(parseInt(classId));
      setStudents(response.data);
    } catch (error) {
      message.error('获取学生列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchExchangeItems = async () => {
    try {
      const response = await exchangeApi.getItems();
      setExchangeItems(response.data);
    } catch (error) {
      message.error('获取兑换项目失败');
    }
  };

  const fetchPointRules = async () => {
    try {
      const response = await pointRuleApi.getRules();
      setPointRules(response.data);
    } catch (error) {
      message.error('获取加扣分规则失败');
    }
  };

  const handleOperation = (student: Student, type: 'add' | 'subtract' | 'exchange') => {
    setSelectedStudent(student);
    setOperationType(type);
    setDescription('');
    
    if (type === 'exchange') {
      setExchangeModalVisible(true);
    } else {
      setOperationModalVisible(true);
    }
  };

  const confirmOperation = async () => {
    if (!selectedStudent) return;

    try {
      await studentApi.updatePoints(selectedStudent.id, operationType, description);
      message.success('操作成功');
      setOperationModalVisible(false);
      setSelectedStudent(null);
      setDescription('');
      fetchStudents();
    } catch (error: any) {
      message.error(error.response?.data?.error || '操作失败');
    }
  };

  const handleRuleOperation = async (rule: PointRule) => {
    if (!selectedStudent) return;

    try {
      const pointsChange = rule.points_change;
      const operationDescription = description ? `${rule.name}: ${description}` : rule.name;
      
      // 调用API进行加分或扣分，传递自定义分值
      await studentApi.updatePoints(selectedStudent.id, operationType, operationDescription, undefined, pointsChange);
      message.success('操作成功');
      setOperationModalVisible(false);
      setSelectedStudent(null);
      setDescription('');
      fetchStudents();
    } catch (error: any) {
      message.error(error.response?.data?.error || '操作失败');
    }
  };

  const handleExchange = async (item: ExchangeItem) => {
    if (!selectedStudent) return;

    try {
      await studentApi.updatePoints(selectedStudent.id, 'exchange', `兑换: ${item.name}`, item.id);
      message.success('兑换成功');
      setExchangeModalVisible(false);
      setSelectedStudent(null);
      fetchStudents();
    } catch (error: any) {
      message.error(error.response?.data?.error || '兑换失败');
    }
  };

  const handleAddStudent = () => {
    setNewStudentName('');
    setNewStudentId('');
    setAddStudentModalVisible(true);
  };

  const confirmAddStudent = async () => {
    if (!newStudentName.trim() || !newStudentId.trim()) {
      message.error('请输入姓名和学号');
      return;
    }

    if (!classId) return;

    try {
      await classApi.addStudent(parseInt(classId), newStudentName.trim(), newStudentId.trim());
      message.success('学生添加成功');
      setAddStudentModalVisible(false);
      setNewStudentName('');
      setNewStudentId('');
      fetchStudents();
    } catch (error: any) {
      message.error(error.response?.data?.error || '添加学生失败');
    }
  };

  const handleDeleteStudent = () => {
    setStudentToDelete(null);
    setDeleteStudentModalVisible(true);
  };

  const confirmDeleteStudent = async () => {
    if (!studentToDelete) {
      message.error('请选择要删除的学生');
      return;
    }

    try {
      await classApi.deleteStudent(studentToDelete);
      message.success('学生删除成功');
      setDeleteStudentModalVisible(false);
      setStudentToDelete(null);
      fetchStudents();
    } catch (error: any) {
      message.error('删除学生失败');
    }
  };

  //获取弹窗标题
  const getOperationTitle = () => {
    switch (operationType) {
      case 'add': return '加分';
      case 'subtract': return '扣分';
      case 'exchange': return '兑换';
      default: return '操作';
    }
  };

  const totalPoints = students.reduce((sum, student) => sum + student.points, 0);
  const totalCoins = students.reduce((sum, student) => sum + student.exchange_coins, 0);

  return (
    <div>
      <Card
        title="学生管理"
        extra={
          <Space>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleAddStudent}
            >
              添加学生
            </Button>
            <Button
              danger
              icon={<DeleteOutlined />}
              onClick={handleDeleteStudent}
            >
              删除学生
            </Button>
            <Button
              icon={<UserOutlined />}
              onClick={() => navigate(`/random-call/${classId}`)}
            >
              随机点名
            </Button>
            <Button
              icon={<TrophyOutlined />}
              onClick={() => navigate(`/leaderboard/${classId}`)}
            >
              查看排行榜
            </Button>
          </Space>
        }
      >
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={6}>
            <Statistic title="学生总数" value={students.length} />
          </Col>
          <Col span={6}>
            <Statistic title="总积分" value={totalPoints} />
          </Col>
          <Col span={6}>
            <Statistic title="总兑换币" value={totalCoins} />
          </Col>
          <Col span={6}>
            <Statistic 
              title="平均积分" 
              value={students.length > 0 ? Math.round(totalPoints / students.length) : 0} 
            />
          </Col>
        </Row>

        {/* 学生卡片网格 */}
        <Row gutter={[16, 16]}>
          {students.map((student) => (
            <Col xs={24} sm={12} md={8} lg={6} xl={4} key={student.id}>
              <Card
                hoverable
                style={{ height: '100%' }}
                bodyStyle={{ padding: '16px' }}
              >
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <p style={{ margin: '0', color: '#666', fontSize: '16px', fontWeight: 'bold' }}>
                    {student.student_id}
                  </p>
                  <h3 style={{ margin: '0 0 8px 0', fontSize: '16px' }}>
                    {student.name}
                  </h3>
                  {student.rank && (
                    <Tag color={student.rank.color} style={{ margin: '4px 0', fontSize: '12px' }}>
                      {student.rank.name}
                    </Tag>
                  )}
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#666' }}>积分:</span>
                    <Tag color={student.points >= 0 ? 'green' : 'red'}>
                      {student.points}
                    </Tag>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '12px', color: '#666' }}>兑换币:</span>
                    <Tag color={student.exchange_coins >= 0 ? 'blue' : 'red'}>
                      {student.exchange_coins}
                    </Tag>
                  </div>
                </div>

                <Space direction="vertical" style={{ width: '100%' }}>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    size="small"
                    block
                    onClick={() => handleOperation(student, 'add')}
                  >
                    加分
                  </Button>
                  <Button
                    danger
                    icon={<MinusOutlined />}
                    size="small"
                    block
                    onClick={() => handleOperation(student, 'subtract')}
                  >
                    扣分
                  </Button>
                  <Button
                    icon={<GiftOutlined />}
                    size="small"
                    block
                    onClick={() => handleOperation(student, 'exchange')}
                    disabled={student.exchange_coins < 1}
                  >
                    兑换
                  </Button>
                </Space>
              </Card>
            </Col>
          ))}
        </Row>

        {students.length === 0 && !loading && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
            暂无学生数据
          </div>
        )}
      </Card>

      {/* 加分/扣分弹窗 */}
      <Modal
        title={getOperationTitle()}
        open={operationModalVisible}
        onCancel={() => {
          setOperationModalVisible(false);
          setSelectedStudent(null);
          setDescription('');
        }}
        footer={null}
        width={600}
      >
        {selectedStudent && (
          <div>
            <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '6px' }}>
              <p style={{ margin: '0 0 8px 0' }}>
                <strong>学生：</strong>{selectedStudent.name} ({selectedStudent.student_id})
              </p>
              <p style={{ margin: '0 0 8px 0' }}>
                <strong>当前积分：</strong>{selectedStudent.points}
              </p>
              <p style={{ margin: '0' }}>
                <strong>当前兑换币：</strong>{selectedStudent.exchange_coins}
              </p>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <Input.TextArea
                placeholder="请输入操作说明（可选）"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            {/* 默认操作按钮 */}
            <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: '#e6f7ff', borderRadius: '6px' }}>
              <p style={{ margin: '0 0 8px 0', fontWeight: 'bold' }}>默认操作：</p>
              <Button
                type="primary"
                onClick={confirmOperation}
                style={{ marginRight: '8px' }}
              >
                {operationType === 'add' ? '加1分' : '扣1分'}
              </Button>
            </div>

            {/* 规则列表 */}
            <div>
              <p style={{ margin: '0 0 8px 0', fontWeight: 'bold' }}>
                {operationType === 'add' ? '加分' : '扣分'}规则：
              </p>
              <List
                dataSource={pointRules.filter(rule => rule.rule_type === operationType)}
                renderItem={(rule) => (
                  <List.Item
                    actions={[
                      <Button
                        key="apply"
                        type="primary"
                        size="small"
                        onClick={() => handleRuleOperation(rule)}
                      >
                        应用
                      </Button>
                    ]}
                  >
                    <List.Item.Meta
                      title={
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>{rule.name}</span>
                          <Tag color={rule.points_change > 0 ? 'green' : 'red'}>
                            {rule.points_change > 0 ? '+' : ''}{rule.points_change}
                          </Tag>
                        </div>
                      }
                                           description={
                       <div>
                         <p style={{ margin: '0 0 4px 0', color: '#666' }}>
                           规则分值: {rule.points_change > 0 ? '+' : ''}{rule.points_change}
                         </p>
                       </div>
                     }
                    />
                  </List.Item>
                )}
              />
              
              {pointRules.filter(rule => rule.rule_type === operationType).length === 0 && (
                <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
                  暂无{operationType === 'add' ? '加分' : '扣分'}规则，请先在加/扣分规则中添加规则
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* 兑换弹窗 */}
      <Modal
        title="兑换项目"
        open={exchangeModalVisible}
        onCancel={() => {
          setExchangeModalVisible(false);
          setSelectedStudent(null);
        }}
        footer={null}
        width={600}
      >
        {selectedStudent && (
          <div>
            <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '6px' }}>
              <p style={{ margin: '0 0 8px 0' }}>
                <strong>学生：</strong>{selectedStudent.name} ({selectedStudent.student_id})
              </p>
              <p style={{ margin: '0' }}>
                <strong>当前兑换币：</strong>
                <Tag color={selectedStudent.exchange_coins >= 0 ? 'blue' : 'red'}>
                  {selectedStudent.exchange_coins}
                </Tag>
              </p>
            </div>
            
            <List
              dataSource={exchangeItems}
              renderItem={(item) => {
                const canExchange = selectedStudent.exchange_coins >= item.coins_required;
                return (
                  <List.Item
                    actions={[
                      <Button
                        key="exchange"
                        type="primary"
                        size="small"
                        disabled={!canExchange}
                        onClick={() => handleExchange(item)}
                      >
                        兑换
                      </Button>
                    ]}
                  >
                    <List.Item.Meta
                      title={
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>{item.name}</span>
                          <Tag color={canExchange ? 'green' : 'red'}>
                            {item.coins_required} 币
                          </Tag>
                        </div>
                      }
                      description={
                        <div>
                          <p style={{ margin: '0 0 4px 0', color: '#666' }}>
                            {item.description || '暂无描述'}
                          </p>
                          {!canExchange && (
                            <p style={{ margin: '0', color: '#ff4d4f', fontSize: '12px' }}>
                              兑换币不足，需要 {item.coins_required} 币，当前只有 {selectedStudent.exchange_coins} 币
                            </p>
                          )}
                        </div>
                      }
                    />
                  </List.Item>
                );
              }}
            />
            
            {exchangeItems.length === 0 && (
              <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
                暂无兑换项目，请先在兑换设置中添加项目
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* 添加学生弹窗 */}
      <Modal
        title="添加学生"
        open={addStudentModalVisible}
        onOk={confirmAddStudent}
        onCancel={() => {
          setAddStudentModalVisible(false);
          setNewStudentName('');
          setNewStudentId('');
        }}
        okText="添加"
        cancelText="取消"
      >
        <div style={{ marginBottom: '16px' }}>
          <label>学号：</label>
          <Input
            placeholder="请输入学号"
            value={newStudentId}
            onChange={(e) => setNewStudentId(e.target.value)}
            style={{ marginTop: '8px' }}
          />
        </div>
        <div>
          <label>姓名：</label>
          <Input
            placeholder="请输入姓名"
            value={newStudentName}
            onChange={(e) => setNewStudentName(e.target.value)}
            style={{ marginTop: '8px' }}
          />
        </div>
      </Modal>

      {/* 删除学生弹窗 */}
      <Modal
        title="删除学生"
        open={deleteStudentModalVisible}
        onOk={confirmDeleteStudent}
        onCancel={() => {
          setDeleteStudentModalVisible(false);
          setStudentToDelete(null);
        }}
        okText="确认删除"
        cancelText="取消"
      >
        <div>
          <p style={{ marginBottom: '16px' }}>请选择要删除的学生：</p>
          <Select
            placeholder="请选择学生"
            style={{ width: '100%' }}
            value={studentToDelete}
            onChange={setStudentToDelete}
            options={students.map(student => ({
              label: `${student.name} (${student.student_id})`,
              value: student.id
            }))}
          />
          {studentToDelete && (
            <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#fff2f0', border: '1px solid #ffccc7', borderRadius: '6px' }}>
              <p style={{ margin: '0', color: '#ff4d4f' }}>
                <strong>警告：</strong>删除学生将同时删除该学生的所有积分历史记录，此操作不可恢复！
              </p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default StudentManagement; 