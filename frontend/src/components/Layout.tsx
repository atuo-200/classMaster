import React, { useState } from 'react';
import { Layout, Menu, theme } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  HomeOutlined,
  TeamOutlined,
  TrophyOutlined,
  SettingOutlined,
  PlusOutlined,
  CrownOutlined,
} from '@ant-design/icons';

const { Header, Content, Sider } = Layout;

interface LayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<LayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);   //控制侧边栏是否折叠，默认不折叠
  const navigate = useNavigate();
  const location = useLocation();  //获取当前路由信息
  const {
    token: { colorBgContainer },
  } = theme.useToken();

  const menuItems = [
    {
      key: '/',
      icon: <HomeOutlined />,
      label: '班级管理',
    },
    {
      key: '/point-rules',
      icon: <PlusOutlined />,
      label: '加/扣分规则',
    },
    {
      key: '/rank-management',
      icon: <CrownOutlined />,
      label: '段位管理',
    },
    {
      key: '/exchange-settings',
      icon: <SettingOutlined />,
      label: '兑换设置',
    },
  ];

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={(value) => setCollapsed(value)}>
        <div className="logo" />  
        <Menu
          theme="dark"
          defaultSelectedKeys={[location.pathname]}  //设置菜单高亮
          mode="inline"
          items={menuItems}
          onClick={handleMenuClick}
        />
      </Sider>
      <Layout className="site-layout">
        <Header style={{ padding: 0, background: colorBgContainer }} />
        <Content style={{ margin: '0 16px' }}>
          <div
            style={{
              padding: 24,
              minHeight: 360,
              background: colorBgContainer,
            }}
          >
            {children}
          </div>
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout; 