import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Row, Col, Statistic, Tabs } from 'antd';
import { useParams } from 'react-router-dom';
import { TrophyOutlined, CrownOutlined, StarOutlined } from '@ant-design/icons';
import { classApi } from '../services/api';

interface Student {
  id: number;
  name: string;
  student_id: string;
  points: number;
  exchange_coins: number;
  rank?: string;
}

interface RankStatistic {
  name: string;
  color: string;
  count: number;
}

interface LeaderboardData {
  points_leaderboard: Student[];
  coins_leaderboard: Student[];
  rank_statistics: RankStatistic[];
}

const Leaderboard: React.FC = () => {
  const { classId } = useParams<{ classId: string }>();
  const [data, setData] = useState<LeaderboardData>({ points_leaderboard: [], coins_leaderboard: [], rank_statistics: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (classId) {
      fetchLeaderboard();
    }
  }, [classId]);

  const fetchLeaderboard = async () => {
    if (!classId) return;
    
    setLoading(true);
    try {
      const response = await classApi.getLeaderboard(parseInt(classId));
      setData(response.data);
    } catch (error) {
      console.error('获取排行榜失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (index: number) => {
    switch (index) {
      case 0:
        return <CrownOutlined style={{ color: '#FFD700', fontSize: '18px' }} />;
      case 1:
        return <StarOutlined style={{ color: '#C0C0C0', fontSize: '18px' }} />;
      case 2:
        return <StarOutlined style={{ color: '#CD7F32', fontSize: '18px' }} />;
      default:
        return <span style={{ color: '#666' }}>{index + 1}</span>;
    }
  };

  const pointsColumns = [
    {
      title: '排名',
      key: 'rank',
      width: 80,
      render: (_: any, __: any, index: number) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {getRankIcon(index)}
        </div>
      ),
    },
    {
      title: '学号',
      dataIndex: 'student_id',
      key: 'student_id',
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '段位',
      dataIndex: 'rank',
      key: 'rank',
      render: (rank: string) => (
        rank ? <Tag color="gold">{rank}</Tag> : <span style={{ color: '#ccc' }}>无段位</span>
      ),
    },
    {
      title: '积分',
      dataIndex: 'points',
      key: 'points',
      render: (points: number) => (
        <Tag color={points >= 0 ? 'green' : 'red'} style={{ fontSize: '16px', fontWeight: 'bold' }}>
          {points}
        </Tag>
      ),
    },
    {
      title: '兑换币',
      dataIndex: 'exchange_coins',
      key: 'exchange_coins',
      render: (coins: number) => (
        <Tag color={coins >= 0 ? 'blue' : 'red'}>
          {coins}
        </Tag>
      ),
    },
  ];

  const coinsColumns = [
    {
      title: '排名',
      key: 'rank',
      width: 80,
      render: (_: any, __: any, index: number) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {getRankIcon(index)}
        </div>
      ),
    },
    {
      title: '学号',
      dataIndex: 'student_id',
      key: 'student_id',
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '段位',
      dataIndex: 'rank',
      key: 'rank',
      render: (rank: string) => (
        rank ? <Tag color="gold">{rank}</Tag> : <span style={{ color: '#ccc' }}>无段位</span>
      ),
    },
    {
      title: '兑换币',
      dataIndex: 'exchange_coins',
      key: 'exchange_coins',
      render: (coins: number) => (
        <Tag color={coins >= 0 ? 'blue' : 'red'} style={{ fontSize: '16px', fontWeight: 'bold' }}>
          {coins}
        </Tag>
      ),
    },
    {
      title: '积分',
      dataIndex: 'points',
      key: 'points',
      render: (points: number) => (
        <Tag color={points >= 0 ? 'green' : 'red'}>
          {points}
        </Tag>
      ),
    },
  ];

  const topPointsStudent = data.points_leaderboard[0];
  const topCoinsStudent = data.coins_leaderboard[0];

  return (
    <div>
      <Card title="班级排行榜">
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col span={6}>
            <Card>
              <Statistic
                title="积分冠军"
                value={topPointsStudent?.name || '-'}
                prefix={topPointsStudent ? <CrownOutlined style={{ color: '#FFD700' }} /> : null}
                suffix={topPointsStudent ? `(${topPointsStudent.points}分)` : ''}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="兑换币冠军"
                value={topCoinsStudent?.name || '-'}
                prefix={topCoinsStudent ? <CrownOutlined style={{ color: '#FFD700' }} /> : null}
                suffix={topCoinsStudent ? `(${topCoinsStudent.exchange_coins}币)` : ''}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="参与学生"
                value={Math.max(data.points_leaderboard.length, data.coins_leaderboard.length)}
                suffix="人"
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="段位数量"
                value={data.rank_statistics.length}
                suffix="个"
              />
            </Card>
          </Col>
        </Row>

        {/* 段位统计 */}
        {data.rank_statistics.length > 0 && (
          <Card title="段位分布" style={{ marginBottom: 24 }}>
            <Row gutter={16}>
              {data.rank_statistics.map((stat, index) => (
                <Col span={6} key={index}>
                  <Card size="small">
                    <Statistic
                      title={
                        <Tag color={stat.color} style={{ margin: 0 }}>
                          {stat.name}
                        </Tag>
                      }
                      value={stat.count}
                      suffix="人"
                    />
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        )}

        <Tabs
          defaultActiveKey="points"
          items={[
            {
              key: 'points',
              label: (
                <span>
                  <TrophyOutlined style={{ color: '#FFD700' }} />
                  积分排行榜
                </span>
              ),
              children: (
                <Table
                  columns={pointsColumns}
                  dataSource={data.points_leaderboard}
                  rowKey="id"
                  loading={loading}
                  pagination={false}
                  size="middle"
                />
              ),
            },
            {
              key: 'coins',
              label: (
                <span>
                  <TrophyOutlined style={{ color: '#1890FF' }} />
                  兑换币排行榜
                </span>
              ),
              children: (
                <Table
                  columns={coinsColumns}
                  dataSource={data.coins_leaderboard}
                  rowKey="id"
                  loading={loading}
                  pagination={false}
                  size="middle"
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};

export default Leaderboard; 