import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import Layout from './components/Layout';
import ClassManagement from './pages/ClassManagement';
import StudentManagement from './pages/StudentManagement';
import ExchangeSettings from './pages/ExchangeSettings';
import Leaderboard from './pages/Leaderboard';
import RandomCall from './pages/RandomCall';
import PointRules from './pages/PointRules';
import RankManagement from './pages/RankManagement';
import './App.css';

const App: React.FC = () => {
  return (
    <ConfigProvider locale={zhCN}>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<ClassManagement />} />
            <Route path="/class/:classId" element={<StudentManagement />} />
            <Route path="/point-rules" element={<PointRules />} />
            <Route path="/rank-management" element={<RankManagement />} />
            <Route path="/exchange-settings" element={<ExchangeSettings />} />
            <Route path="/leaderboard/:classId" element={<Leaderboard />} />
            <Route path="/random-call/:classId" element={<RandomCall />} />
          </Routes>
        </Layout>
      </Router>
    </ConfigProvider>
  );
};

export default App;