from flask import Flask, request, jsonify, send_file
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from datetime import datetime
import os
from openpyxl import Workbook, load_workbook
from io import BytesIO

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///class_master.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = '123456'

db = SQLAlchemy(app)
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

# 数据模型 
class Class(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Student(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    student_id = db.Column(db.String(50), nullable=False)
    points = db.Column(db.Integer, default=0)
    exchange_coins = db.Column(db.Integer, default=0)
    class_id = db.Column(db.Integer, nullable=False)  
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class ExchangeItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    coins_required = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class PointHistory(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, nullable=False)  
    operation_type = db.Column(db.String(20), nullable=False)
    points_change = db.Column(db.Integer, default=0)
    coins_change = db.Column(db.Integer, default=0)
    description = db.Column(db.String(200))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class PointRule(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    points_change = db.Column(db.Integer, nullable=False)  # 正数为加分，负数为扣分
    rule_type = db.Column(db.String(20), nullable=False)  # 'add' 或 'subtract'
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Rank(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)  # 段位名称
    min_points = db.Column(db.Integer, nullable=False)  # 最低积分
    max_points = db.Column(db.Integer, nullable=False)  # 最高积分
    description = db.Column(db.Text)  # 段位描述
    color = db.Column(db.String(20), default='#1890ff')  # 段位颜色
    sort_order = db.Column(db.Integer, default=0)  # 排序顺序
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

# 创建数据库表
with app.app_context():
    db.create_all()

# 查看班级列表
@app.route('/api/classes', methods=['GET'])
def get_classes():
    classes = Class.query.all()
    result = []
    for c in classes:
        # 手动计算学生数量
        student_count = Student.query.filter_by(class_id=c.id).count()
        result.append({
            'id': c.id,
            'name': c.name,
            'created_at': c.created_at.isoformat(),
            'student_count': student_count
        })
    return jsonify(result)

# 创建班级-提交班级名称
@app.route('/api/classes', methods=['POST'])
def create_class():
    data = request.get_json()
    if not data or 'name' not in data:
        return jsonify({'error': '班级名称不能为空'}), 400
    
    new_class = Class(name=data['name'])
    db.session.add(new_class)
    db.session.commit()
    
    return jsonify({
        'id': new_class.id,
        'name': new_class.name,
        'created_at': new_class.created_at.isoformat()
    }), 201

# 删除班级-连带删除该班级的所有学生
@app.route('/api/classes/<int:class_id>', methods=['DELETE'])
def delete_class(class_id):
    # 验证 SECRET_KEY
    secret_key = request.headers.get('X-Secret-Key')
    if not secret_key or secret_key != app.config['SECRET_KEY']:
        return jsonify({'error': '验证失败，需要正确的 SECRET_KEY'}), 401
    
    try:
        class_obj = Class.query.get_or_404(class_id)
        
        # 删除该班级的所有学生
        students_deleted = Student.query.filter_by(class_id=class_id).delete()
        
        # 删除空班级
        db.session.delete(class_obj)
        db.session.commit()
        
        return jsonify({
            'message': f'班级删除成功，删除了 {students_deleted} 名学生'
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'删除班级失败: {str(e)}'}), 500

# 获取学生名单模板文件
@app.route('/api/classes/<int:class_id>/students/template', methods=['GET'])
def download_template(class_id):
    class_obj = Class.query.get_or_404(class_id)
    
    # 创建excel工作簿
    wb = Workbook()
    # 获取默认活动工作表
    ws = wb.active
    ws.title = "班级名单模板"
    
    ws['A1'] = '学号'
    ws['B1'] = '姓名'
    
    ws.column_dimensions['A'].width = 15
    ws.column_dimensions['B'].width = 15
    
    output = BytesIO()
    wb.save(output)
    # 流指针置0即流开头！必须，否则发送为空
    output.seek(0)
    
    return send_file(
        output,
        mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        as_attachment=True,
        download_name=f'{class_obj.name}_学生名单模板.xlsx'
    )
# 导入学生名单
@app.route('/api/classes/<int:class_id>/students/import', methods=['POST'])
def import_students(class_id):
    class_obj = Class.query.get_or_404(class_id)
    
    file = request.files['file']

    try:
        wb = load_workbook(file)
        ws = wb.active
        
        imported_count = 0
        # 从第2行开始读取，只读取单元格的值
        for row in ws.iter_rows(min_row=2, values_only=True):
            if row[0] and row[1]:
                student_id = str(row[0]).strip()
                name = str(row[1]).strip()
                
                # 检查同一班级中是否已存在该学号的学生，如果有，不重复导入
                existing_student = Student.query.filter_by(
                    student_id=student_id, 
                    class_id=class_id
                ).first()
                if not existing_student:
                    new_student = Student(
                        name=name,
                        student_id=student_id,
                        class_id=class_id
                    )
                    db.session.add(new_student)
                    imported_count += 1
        
        db.session.commit()
        return jsonify({
            'message': f'成功导入 {imported_count} 名学生',
            'imported_count': imported_count
        })
        
    except Exception as e:
        return jsonify({'error': f'文件处理错误: {str(e)}'}), 400

# 查看学生名单
@app.route('/api/classes/<int:class_id>/students', methods=['GET'])
def get_students(class_id):
    class_obj = Class.query.get_or_404(class_id)
    students = Student.query.filter_by(class_id=class_id).all()
    
    result = []
    for s in students:
        rank = get_student_rank(s.points)
        # id是row id，这个字段必须有，因为每个班都用同样的学号范围，比如1-50
        student_data = {
            'id': s.id,
            'name': s.name,
            'student_id': s.student_id,
            'points': s.points,
            'exchange_coins': s.exchange_coins,
            'created_at': s.created_at.isoformat()
        }
        # 学生表不存储段位信息，避免加扣分时额外涉及段位的重新计算
        if rank:
            student_data['rank'] = {
                'id': rank.id,
                'name': rank.name,
                'color': rank.color,
                'description': rank.description
            }
        
        result.append(student_data)
    
    return jsonify(result)

# 添加单个学生
@app.route('/api/classes/<int:class_id>/students', methods=['POST'])
def add_student(class_id):
    class_obj = Class.query.get_or_404(class_id)
    data = request.get_json()
    
    if not data or 'name' not in data or 'student_id' not in data:
        return jsonify({'error': '姓名和学号不能为空'}), 400
    
    name = data['name'].strip()
    student_id = data['student_id'].strip()
    
    if not name or not student_id:
        return jsonify({'error': '姓名和学号不能为空'}), 400
    
    # 检查同一班级中是否已存在该学号的学生，不重复添加
    existing_student = Student.query.filter_by(
        student_id=student_id, 
        class_id=class_id
    ).first()
    
    if existing_student:
        return jsonify({'error': '该学号学生已存在于本班级中'}), 400
    
    new_student = Student(
        name=name,
        student_id=student_id,
        class_id=class_id
    )
    db.session.add(new_student)
    db.session.commit()
    
    return jsonify({
        'id': new_student.id,
        'name': new_student.name,
        'student_id': new_student.student_id,
        'points': new_student.points,
        'exchange_coins': new_student.exchange_coins,
        'created_at': new_student.created_at.isoformat()
    }), 201

# 删除单个学生
# 这里的student_id，实际前端传过来的是数据库的主键id，而不是学号
@app.route('/api/students/<int:student_id>', methods=['DELETE'])
def delete_student(student_id):
    student = Student.query.get_or_404(student_id)
    
    # 删除该学生的所有积分历史记录
    PointHistory.query.filter_by(student_id=student_id).delete()
    
    # 删除学生
    db.session.delete(student)
    db.session.commit()
    
    return jsonify({'message': '学生删除成功'})

# 加/扣分/兑换
# 这里的student_id，实际前端传过来的是数据库的主键id，而不是学号
@app.route('/api/students/<int:student_id>/points', methods=['POST'])
def update_student_points(student_id):
    student = Student.query.get_or_404(student_id)
    data = request.get_json()
    
    if not data or 'operation' not in data:
        return jsonify({'error': '操作类型不能为空'}), 400
    
    operation = data['operation']
    description = data.get('description', '')
    points_change = data.get('points_change', None)
    coins_change = data.get('coins_change', None)
    
    if operation == 'add':
        if points_change is not None:
            # 使用自定义分值
            student.points += points_change
            student.exchange_coins += points_change
            actual_points_change = points_change
            actual_coins_change = points_change
        else:
            # 默认加1分
            student.points += 1
            student.exchange_coins += 1
            actual_points_change = 1
            actual_coins_change = 1
    elif operation == 'subtract':
        if points_change is not None:
            # 使用自定义分值
            student.points += points_change  # 这里points_change 是负数
            student.exchange_coins += points_change
            actual_points_change = points_change
            actual_coins_change = points_change
        else:
            # 默认扣1分
            student.points -= 1
            student.exchange_coins -= 1
            actual_points_change = -1
            actual_coins_change = -1
    elif operation == 'exchange':
        # 检查是否有兑换项目ID
        exchange_item_id = data.get('exchange_item_id')
        if not exchange_item_id:
            return jsonify({'error': '兑换项目ID不能为空'}), 400
        
        # 获取兑换项目信息
        exchange_item = ExchangeItem.query.get(exchange_item_id)
        if not exchange_item:
            return jsonify({'error': '兑换项目不存在'}), 404
        
        # 检查兑换币是否足够
        if student.exchange_coins < exchange_item.coins_required:
            return jsonify({'error': f'兑换币不足，需要 {exchange_item.coins_required} 币，当前只有 {student.exchange_coins} 币'}), 400
        
        # 扣除相应的兑换币
        student.exchange_coins -= exchange_item.coins_required
        actual_points_change = 0
        actual_coins_change = -exchange_item.coins_required
        
        # 更新描述，包含兑换项目名称
        if not description:
            description = f"兑换: {exchange_item.name}"
    else:
        return jsonify({'error': '无效的操作类型'}), 400
    
    history = PointHistory(
        student_id=student_id,
        operation_type=operation,
        points_change=actual_points_change,
        coins_change=actual_coins_change,
        description=description
    )
    db.session.add(history)
    db.session.commit()
    
    return jsonify({
        'id': student.id,
        'name': student.name,
        'points': student.points,
        'exchange_coins': student.exchange_coins
    })

# 查看班级排行榜
@app.route('/api/classes/<int:class_id>/leaderboard', methods=['GET'])
def get_leaderboard(class_id):
    class_obj = Class.query.get_or_404(class_id)
    
    points_leaderboard = Student.query.filter_by(class_id=class_id)\
        .order_by(Student.points.desc()).limit(10).all()
    
    coins_leaderboard = Student.query.filter_by(class_id=class_id)\
        .order_by(Student.exchange_coins.desc()).limit(10).all()
    
    # 统计某某段位的人数
    all_students = Student.query.filter_by(class_id=class_id).all()
    rank_stats = {}
    
    for student in all_students:
        rank = get_student_rank(student.points)
        if rank:
            rank_name = rank.name
            if rank_name not in rank_stats:
                rank_stats[rank_name] = {
                    'name': rank_name,
                    'color': rank.color,
                    'count': 0
                }
            rank_stats[rank_name]['count'] += 1
    
    # 转换为列表并按学生数量排序
    rank_statistics = list(rank_stats.values())
    rank_statistics.sort(key=lambda x: x['count'], reverse=True)
    
    return jsonify({
        'points_leaderboard': [{
            'id': s.id,
            'name': s.name,
            'student_id': s.student_id,
            'points': s.points,
            'exchange_coins': s.exchange_coins,
            'rank': get_student_rank(s.points).name if get_student_rank(s.points) else None
        } for s in points_leaderboard],
        'coins_leaderboard': [{
            'id': s.id,
            'name': s.name,
            'student_id': s.student_id,
            'points': s.points,
            'exchange_coins': s.exchange_coins,
            'rank': get_student_rank(s.points).name if get_student_rank(s.points) else None
        } for s in coins_leaderboard],
        'rank_statistics': rank_statistics
    })

# 获取兑换项目列表
@app.route('/api/exchange-items', methods=['GET'])
def get_exchange_items():
    items = ExchangeItem.query.all()
    return jsonify([{
        'id': item.id,
        'name': item.name,
        'description': item.description,
        'coins_required': item.coins_required,
        'created_at': item.created_at.isoformat()
    } for item in items])

# 添加兑换项目
@app.route('/api/exchange-items', methods=['POST'])
def create_exchange_item():
    data = request.get_json()
    if not data or 'name' not in data or 'coins_required' not in data:
        return jsonify({'error': '名称和所需兑换币不能为空'}), 400
    
    new_item = ExchangeItem(
        name=data['name'],
        description=data.get('description', ''),
        coins_required=data['coins_required']
    )
    db.session.add(new_item)
    db.session.commit()
    
    return jsonify({
        'id': new_item.id,
        'name': new_item.name,
        'description': new_item.description,
        'coins_required': new_item.coins_required,
        'created_at': new_item.created_at.isoformat()
    }), 201

# 更新兑换项目
@app.route('/api/exchange-items/<int:item_id>', methods=['PUT'])
def update_exchange_item(item_id):
    item = ExchangeItem.query.get_or_404(item_id)
    data = request.get_json()
    
    if 'name' in data:
        item.name = data['name']
    if 'description' in data:
        item.description = data['description']
    if 'coins_required' in data:
        item.coins_required = data['coins_required']
    
    db.session.commit()
    
    return jsonify({
        'id': item.id,
        'name': item.name,
        'description': item.description,
        'coins_required': item.coins_required,
        'created_at': item.created_at.isoformat()
    })

# 删除兑换项目
@app.route('/api/exchange-items/<int:item_id>', methods=['DELETE'])
def delete_exchange_item(item_id):
    item = ExchangeItem.query.get_or_404(item_id)
    db.session.delete(item)
    db.session.commit()
    return jsonify({'message': '兑换项目删除成功'})

# 获取加/扣分规则
@app.route('/api/point-rules', methods=['GET'])
def get_point_rules():
    rules = PointRule.query.filter_by(is_active=True).all()
    return jsonify([{
        'id': rule.id,
        'name': rule.name,
        'points_change': rule.points_change,
        'rule_type': rule.rule_type,
        'is_active': rule.is_active,
        'created_at': rule.created_at.isoformat()
    } for rule in rules])

# 添加加/扣分规则
@app.route('/api/point-rules', methods=['POST'])
def create_point_rule():
    data = request.get_json()
    if not data or 'name' not in data or 'points_change' not in data or 'rule_type' not in data:
        return jsonify({'error': '规则名称、分值变化和规则类型不能为空'}), 400
    
    # 该项目前端对规则类型、分值做了基本的验证，这里是后端的二重验证
    # 验证规则类型
    if data['rule_type'] not in ['add', 'subtract']:
        return jsonify({'error': '规则类型必须是 add 或 subtract'}), 400
    
    # 验证分值变化
    points_change = data['points_change']
    if data['rule_type'] == 'add' and points_change <= 0:
        return jsonify({'error': '加分规则的分值必须大于0'}), 400
    if data['rule_type'] == 'subtract' and points_change >= 0:
        return jsonify({'error': '扣分规则的分值必须小于0'}), 400
    
    new_rule = PointRule(
        name=data['name'],
        points_change=points_change,
        rule_type=data['rule_type']
    )
    db.session.add(new_rule)
    db.session.commit()
    
    return jsonify({
        'id': new_rule.id,
        'name': new_rule.name,
        'points_change': new_rule.points_change,
        'rule_type': new_rule.rule_type,
        'is_active': new_rule.is_active,
        'created_at': new_rule.created_at.isoformat()
    }), 201

# 更新加/扣分规则
@app.route('/api/point-rules/<int:rule_id>', methods=['PUT'])
def update_point_rule(rule_id):
    rule = PointRule.query.get_or_404(rule_id)
    data = request.get_json()
    
    if 'name' in data:
        rule.name = data['name']
    if 'points_change' in data:
        points_change = data['points_change']
        # 验证分值变化
        if rule.rule_type == 'add' and points_change <= 0:
            return jsonify({'error': '加分规则的分值必须大于0'}), 400
        if rule.rule_type == 'subtract' and points_change >= 0:
            return jsonify({'error': '扣分规则的分值必须小于0'}), 400
        rule.points_change = points_change
    if 'rule_type' in data:
        if data['rule_type'] not in ['add', 'subtract']:
            return jsonify({'error': '规则类型必须是 add 或 subtract'}), 400
        rule.rule_type = data['rule_type']
    
    db.session.commit()
    
    return jsonify({
        'id': rule.id,
        'name': rule.name,
        'points_change': rule.points_change,
        'rule_type': rule.rule_type,
        'is_active': rule.is_active,
        'created_at': rule.created_at.isoformat()
    })

# 删除加/扣分规则
@app.route('/api/point-rules/<int:rule_id>', methods=['DELETE'])
def delete_point_rule(rule_id):
    rule = PointRule.query.get_or_404(rule_id)
    rule.is_active = False  # 软删除
    db.session.commit()
    return jsonify({'message': '规则删除成功'})


# 获取段位信息列表
@app.route('/api/ranks', methods=['GET'])
def get_ranks():
    ranks = Rank.query.filter_by(is_active=True).order_by(Rank.sort_order.desc(), Rank.min_points.desc()).all()
    return jsonify([{
        'id': rank.id,
        'name': rank.name,
        'min_points': rank.min_points,
        'max_points': rank.max_points,
        'description': rank.description,
        'color': rank.color,
        'sort_order': rank.sort_order,
        'is_active': rank.is_active,
        'created_at': rank.created_at.isoformat()
    } for rank in ranks])

# 添加段位信息
@app.route('/api/ranks', methods=['POST'])
def create_rank():
    data = request.get_json()
    if not data or 'name' not in data or 'min_points' not in data or 'max_points' not in data:
        return jsonify({'error': '段位名称、最低积分和最高积分不能为空'}), 400
    
    # 验证积分区间
    min_points = data['min_points']
    max_points = data['max_points']
    if min_points >= max_points:
        return jsonify({'error': '最低积分必须小于最高积分'}), 400
    
    # 检查是否有重叠的积分区间
    existing_rank = Rank.query.filter(
        Rank.is_active == True,
        Rank.min_points <= max_points,
        Rank.max_points >= min_points
    ).first()
    
    if existing_rank:
        return jsonify({'error': f'积分区间与现有段位"{existing_rank.name}"重叠'}), 400
    
    new_rank = Rank(
        name=data['name'],
        min_points=min_points,
        max_points=max_points,
        description=data.get('description', ''),
        color=data.get('color', '#1890ff'),
        sort_order=data.get('sort_order', 0)
    )
    db.session.add(new_rank)
    db.session.commit()
    
    return jsonify({
        'id': new_rank.id,
        'name': new_rank.name,
        'min_points': new_rank.min_points,
        'max_points': new_rank.max_points,
        'description': new_rank.description,
        'color': new_rank.color,
        'sort_order': new_rank.sort_order,
        'is_active': new_rank.is_active,
        'created_at': new_rank.created_at.isoformat()
    }), 201

# 修改段位信息
@app.route('/api/ranks/<int:rank_id>', methods=['PUT'])
def update_rank(rank_id):
    rank = Rank.query.get_or_404(rank_id)
    data = request.get_json()
    
    if 'name' in data:
        rank.name = data['name']
    if 'description' in data:
        rank.description = data['description']
    if 'color' in data:
        rank.color = data['color']
    if 'sort_order' in data:
        rank.sort_order = data['sort_order']
    if 'min_points' in data or 'max_points' in data:
        min_points = data.get('min_points', rank.min_points)
        max_points = data.get('max_points', rank.max_points)
        
        if min_points >= max_points:
            return jsonify({'error': '最低积分必须小于最高积分'}), 400
        
        # 检查是否有重叠的积分区间（排除自己）
        existing_rank = Rank.query.filter(
            Rank.is_active == True,
            Rank.id != rank_id,
            Rank.min_points <= max_points,
            Rank.max_points >= min_points
        ).first()
        
        if existing_rank:
            return jsonify({'error': f'积分区间与现有段位"{existing_rank.name}"重叠'}), 400
        
        rank.min_points = min_points
        rank.max_points = max_points
    
    db.session.commit()
    
    return jsonify({
        'id': rank.id,
        'name': rank.name,
        'min_points': rank.min_points,
        'max_points': rank.max_points,
        'description': rank.description,
        'color': rank.color,
        'sort_order': rank.sort_order,
        'is_active': rank.is_active,
        'created_at': rank.created_at.isoformat()
    })

# 删除段位信息
@app.route('/api/ranks/<int:rank_id>', methods=['DELETE'])
def delete_rank(rank_id):
    rank = Rank.query.get_or_404(rank_id)
    rank.is_active = False  # 软删除
    db.session.commit()
    return jsonify({'message': '段位删除成功'})

# 获取学生段位的辅助函数
def get_student_rank(points):
    rank = Rank.query.filter(
        Rank.is_active == True,
        Rank.min_points <= points,
        Rank.max_points >= points
    ).first()
    
    return rank



if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000) 