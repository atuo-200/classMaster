import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, message, Row, Col, Statistic, Space, Modal, Input } from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import { classApi, studentApi } from '../services/api';
import './RandomCall.css';

interface Student {
  id: number;
  name: string;
  student_id: string;
  points: number;
  exchange_coins: number;
  created_at: string;
}

const RandomCall: React.FC = () => {
  const { classId } = useParams<{ classId: string }>();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [rotation, setRotation] = useState(0);
  const [addPointsModalVisible, setAddPointsModalVisible] = useState(false);
  const [description, setDescription] = useState('');
  const navigate = useNavigate();
  const wheelRef = useRef<HTMLDivElement>(null);

  // 颜色数组用于轮盘分区
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
    '#F8C471', '#82E0AA', '#F1948A', '#85C1E9', '#D7BDE2',
    '#F9E79F', '#ABEBC6', '#FAD7A0', '#AED6F1', '#F5B7B1'
  ];

  useEffect(() => {
    if (classId) {
      fetchStudents();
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

  const spinWheel = () => {
    if (students.length === 0 || isSpinning) return;

    setIsSpinning(true);
    setSelectedStudent(null);

    // 随机选择学生
    const randomIndex = Math.floor(Math.random() * students.length);
    const selected = students[randomIndex];
    
    // 计算旋转角度
    const segmentAngle = 360 / students.length;
    const targetAngle = randomIndex * segmentAngle + segmentAngle / 2;
    
    // 添加多圈旋转效果
    const extraRotations = 5; // 额外旋转5圈
    const finalRotation = rotation + (360 * extraRotations) + (360 - targetAngle);
    
    setRotation(finalRotation);

    // 动画结束后设置选中的学生
    setTimeout(() => {
      setSelectedStudent(selected);
      setIsSpinning(false);
      message.success(`恭喜！选中了 ${selected.name}`);
    }, 3000);
  };

  const resetWheel = () => {
    setRotation(0);
    setSelectedStudent(null);
  };

  const handleAddPoints = () => {
    setDescription('');
    setAddPointsModalVisible(true);
  };

  const confirmAddPoints = async () => {
    if (!selectedStudent) return;

    try {
      await studentApi.updatePoints(selectedStudent.id, 'add', description || '随机点名回答正确');
      message.success('加分成功');
      setAddPointsModalVisible(false);
      setDescription('');
      // 刷新学生数据以显示更新后的积分
      fetchStudents();
    } catch (error: any) {
      message.error(error.response?.data?.error || '加分失败');
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        加载中...
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <p>该班级暂无学生</p>
        <Button onClick={() => navigate(`/class/${classId}`)}>
          返回学生管理
        </Button>
      </div>
    );
  }

  const segmentAngle = 360 / students.length;

  return (
    <div>
      <Card
        title="随机点名"
        extra={
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate(`/class/${classId}`)}
          >
            返回学生管理
          </Button>
        }
      >
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col span={8}>
            <Statistic title="班级学生数" value={students.length} />
          </Col>
          <Col span={8}>
            <Statistic title="当前选中" value={selectedStudent?.name || '未选择'} />
          </Col>
          <Col span={8}>
            <Statistic title="学号" value={selectedStudent?.student_id || '-'} />
          </Col>
        </Row>

        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div className="wheel-container">
            <div 
              ref={wheelRef}
              className="wheel"
              style={{ 
                transform: `rotate(${rotation}deg)`,
                transition: isSpinning ? 'transform 3s cubic-bezier(0.25, 0.46, 0.45, 0.94)' : 'none'
              }}
            >
              {students.map((student, index) => {
                const angle = index * segmentAngle;
                const color = colors[index % colors.length];
                
                return (
                  <div
                    key={student.id}
                    className="wheel-segment"
                    style={{
                      transform: `rotate(${angle}deg)`,
                      backgroundColor: color,
                      width: `${100 / students.length}%`
                    }}
                  >
                    <div 
                      className="segment-content"
                      style={{
                        transform: `rotate(${segmentAngle / 2}deg)`
                      }}
                    >
                      <span className="student-name"></span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="wheel-pointer"></div>
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <Space size="large">
            <Button
              type="primary"
              size="large"
              onClick={spinWheel}
              disabled={isSpinning}
              loading={isSpinning}
            >
              {isSpinning ? '抽取中...' : '开始抽取'}
            </Button>
            <Button
              icon={<ReloadOutlined />}
              size="large"
              onClick={resetWheel}
              disabled={isSpinning}
            >
              重置
            </Button>
          </Space>
        </div>

        {selectedStudent && (
          <Card 
            title="选中结果" 
            style={{ marginTop: 24, backgroundColor: '#f6ffed', borderColor: '#52c41a' }}
          >
            <Row gutter={16}>
              <Col span={6}>
                <Statistic title="姓名" value={selectedStudent.name} />
              </Col>
              <Col span={6}>
                <Statistic title="学号" value={selectedStudent.student_id} />
              </Col>
              <Col span={6}>
                <Statistic title="积分" value={selectedStudent.points} />
              </Col>
              <Col span={6}>
                <Statistic title="兑换币" value={selectedStudent.exchange_coins} />
              </Col>
            </Row>
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <Button
                type="primary"
                size="large"
                onClick={handleAddPoints}
                style={{ marginRight: 16 }}
              >
                回答正确，加分
              </Button>
            </div>
          </Card>
        )}
      </Card>

      {/* 加分确认弹窗 */}
      <Modal
        title="加分确认"
        open={addPointsModalVisible}
        onOk={confirmAddPoints}
        onCancel={() => {
          setAddPointsModalVisible(false);
          setDescription('');
        }}
        okText="确认加分"
        cancelText="取消"
      >
        {selectedStudent && (
          <div>
            <p><strong>学生：</strong>{selectedStudent.name} ({selectedStudent.student_id})</p>
            <p><strong>当前积分：</strong>{selectedStudent.points}</p>
            <p><strong>当前兑换币：</strong>{selectedStudent.exchange_coins}</p>
            <div style={{ marginTop: 16 }}>
              <label>加分说明（可选）：</label>
              <Input.TextArea
                placeholder="请输入加分说明，如：回答问题正确、积极参与等"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                style={{ marginTop: 8 }}
              />
            </div>
            <p style={{ marginTop: 16, color: '#52c41a', fontSize: '14px' }}>
              <strong>提示：</strong>加分后学生将获得 +1 积分和 +1 兑换币
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default RandomCall; 