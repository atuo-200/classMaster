import requests
import json

# （可选）如需要默认提供的段位配置


BASE_URL = 'http://localhost:5000/api'

def init_ranks():
    print("初始化段位设置...")
    
    # 段位配置
    ranks = [
        {
            "name": "最强学霸",
            "min_points": 180,
            "max_points": 200,
            "description": "每节课近乎满分，额外挑战全部完成！",
            "color": "#FFD700",  # 金色
            "sort_order": 7
        },
        {
            "name": "荣耀学尊",
            "min_points": 160,
            "max_points": 179,
            "description": "稳定高效完成任务，积极参与所有环节",
            "color": "#FF6B6B",  # 红色
            "sort_order": 6
        },
        {
            "name": "永恒钻石",
            "min_points": 140,
            "max_points": 159,
            "description": "作业全勤+高质量，纪律优异，主动回答问题",
            "color": "#4ECDC4",  # 青色
            "sort_order": 5
        },
        {
            "name": "尊贵铂金",
            "min_points": 110,
            "max_points": 139,
            "description": "按时完成任务，遵守纪律，偶尔回答问题（达标中上水平）",
            "color": "#A8E6CF",  # 浅绿色
            "sort_order": 4
        },
        {
            "name": "荣耀黄金",
            "min_points": 80,
            "max_points": 109,
            "description": "基础任务完成，纪律合格（中等努力即可达到）",
            "color": "#FFD93D",  # 黄色
            "sort_order": 3
        },
        {
            "name": "秩序白银",
            "min_points": 50,
            "max_points": 79,
            "description": "缺勤部分任务或纪律分，需加强参与",
            "color": "#C0C0C0",  # 银色
            "sort_order": 2
        },
        {
            "name": "倔强青铜",
            "min_points": 20,
            "max_points": 49,
            "description": "任务漏交较多，课堂参与度低",
            "color": "#CD7F32",  # 铜色
            "sort_order": 1
        }
    ]
    
    # 先删除所有现有段位
    print("清理现有段位...")
    try:
        response = requests.get(f'{BASE_URL}/ranks')
        if response.status_code == 200:
            existing_ranks = response.json()
            for rank in existing_ranks:
                requests.delete(f'{BASE_URL}/ranks/{rank["id"]}')
                print(f"删除段位: {rank['name']}")
    except Exception as e:
        print(f"清理段位时出错: {e}")
    
    # 创建新段位
    print("\n创建新段位...")
    for rank in ranks:
        try:
            response = requests.post(f'{BASE_URL}/ranks', json=rank)
            if response.status_code == 201:
                print(f"✓ 创建段位成功: {rank['name']} ({rank['min_points']}-{rank['max_points']}分)")
            else:
                print(f"✗ 创建段位失败: {rank['name']} - {response.text}")
        except Exception as e:
            print(f"✗ 创建段位出错: {rank['name']} - {e}")
    
    # 验证段位创建
    print("\n验证段位创建...")
    try:
        response = requests.get(f'{BASE_URL}/ranks')
        if response.status_code == 200:
            created_ranks = response.json()
            print(f"成功创建 {len(created_ranks)} 个段位:")
            for rank in created_ranks:
                print(f"  - {rank['name']}: {rank['min_points']}-{rank['max_points']}分")
        else:
            print("获取段位列表失败")
    except Exception as e:
        print(f"验证段位时出错: {e}")

if __name__ == "__main__":
    init_ranks() 