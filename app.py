from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from pymongo import MongoClient
from bson import ObjectId
from datetime import datetime
import os
import certifi
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__, static_folder='static')
CORS(app)

# MongoDB Connection
MONGODB_URI = os.getenv('MONGODB_URI')
DATABASE_NAME = os.getenv('DATABASE_NAME', 'baby_tracker')

# Use certifi for SSL certificate verification on macOS
client = MongoClient(MONGODB_URI, tlsCAFile=certifi.where())
db = client[DATABASE_NAME]

# Collections
babies_collection = db['babies']
feedings_collection = db['feedings']
diapers_collection = db['diapers']
sleep_collection = db['sleep']
growth_collection = db['growth']

def serialize_doc(doc):
    """Convert MongoDB document to JSON serializable format"""
    if doc is None:
        return None
    doc['_id'] = str(doc['_id'])
    return doc

def serialize_docs(docs):
    """Convert list of MongoDB documents to JSON serializable format"""
    return [serialize_doc(doc) for doc in docs]

# Serve static files
@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

@app.route('/<path:path>')
def static_files(path):
    return send_from_directory('static', path)

# Baby endpoints
@app.route('/api/babies', methods=['GET'])
def get_babies():
    babies = list(babies_collection.find().sort('created_at', -1))
    return jsonify(serialize_docs(babies))

@app.route('/api/babies', methods=['POST'])
def create_baby():
    data = request.json
    baby = {
        'name': data['name'],
        'birth_date': data.get('birth_date'),
        'gender': data.get('gender'),
        'photo_url': data.get('photo_url'),
        'created_at': datetime.utcnow().isoformat()
    }
    result = babies_collection.insert_one(baby)
    baby['_id'] = str(result.inserted_id)
    return jsonify(baby), 201

@app.route('/api/babies/<baby_id>', methods=['GET'])
def get_baby(baby_id):
    baby = babies_collection.find_one({'_id': ObjectId(baby_id)})
    if baby:
        return jsonify(serialize_doc(baby))
    return jsonify({'error': 'Baby not found'}), 404

@app.route('/api/babies/<baby_id>', methods=['DELETE'])
def delete_baby(baby_id):
    result = babies_collection.delete_one({'_id': ObjectId(baby_id)})
    if result.deleted_count:
        return jsonify({'message': 'Baby deleted'})
    return jsonify({'error': 'Baby not found'}), 404

# Feeding endpoints
@app.route('/api/babies/<baby_id>/feedings', methods=['GET'])
def get_feedings(baby_id):
    limit = int(request.args.get('limit', 50))
    feedings = list(feedings_collection.find({'baby_id': baby_id}).sort('timestamp', -1).limit(limit))
    return jsonify(serialize_docs(feedings))

@app.route('/api/babies/<baby_id>/feedings', methods=['POST'])
def create_feeding(baby_id):
    data = request.json
    feeding = {
        'baby_id': baby_id,
        'type': data['type'],  # 'breast', 'bottle', 'solid'
        'amount': data.get('amount'),
        'unit': data.get('unit', 'ml'),
        'duration': data.get('duration'),  # minutes for breastfeeding
        'side': data.get('side'),  # 'left', 'right', 'both'
        'notes': data.get('notes', ''),
        'timestamp': data.get('timestamp', datetime.utcnow().isoformat()),
        'created_at': datetime.utcnow().isoformat()
    }
    result = feedings_collection.insert_one(feeding)
    feeding['_id'] = str(result.inserted_id)
    return jsonify(feeding), 201

@app.route('/api/feedings/<feeding_id>', methods=['DELETE'])
def delete_feeding(feeding_id):
    result = feedings_collection.delete_one({'_id': ObjectId(feeding_id)})
    if result.deleted_count:
        return jsonify({'message': 'Feeding deleted'})
    return jsonify({'error': 'Feeding not found'}), 404

# Diaper endpoints
@app.route('/api/babies/<baby_id>/diapers', methods=['GET'])
def get_diapers(baby_id):
    limit = int(request.args.get('limit', 50))
    diapers = list(diapers_collection.find({'baby_id': baby_id}).sort('timestamp', -1).limit(limit))
    return jsonify(serialize_docs(diapers))

@app.route('/api/babies/<baby_id>/diapers', methods=['POST'])
def create_diaper(baby_id):
    data = request.json
    diaper = {
        'baby_id': baby_id,
        'type': data['type'],  # 'wet', 'dirty', 'both'
        'notes': data.get('notes', ''),
        'timestamp': data.get('timestamp', datetime.utcnow().isoformat()),
        'created_at': datetime.utcnow().isoformat()
    }
    result = diapers_collection.insert_one(diaper)
    diaper['_id'] = str(result.inserted_id)
    return jsonify(diaper), 201

@app.route('/api/diapers/<diaper_id>', methods=['DELETE'])
def delete_diaper(diaper_id):
    result = diapers_collection.delete_one({'_id': ObjectId(diaper_id)})
    if result.deleted_count:
        return jsonify({'message': 'Diaper deleted'})
    return jsonify({'error': 'Diaper not found'}), 404

# Sleep endpoints
@app.route('/api/babies/<baby_id>/sleep', methods=['GET'])
def get_sleep_records(baby_id):
    limit = int(request.args.get('limit', 50))
    sleep_records = list(sleep_collection.find({'baby_id': baby_id}).sort('start_time', -1).limit(limit))
    return jsonify(serialize_docs(sleep_records))

@app.route('/api/babies/<baby_id>/sleep', methods=['POST'])
def create_sleep_record(baby_id):
    data = request.json
    sleep_record = {
        'baby_id': baby_id,
        'start_time': data['start_time'],
        'end_time': data.get('end_time'),
        'duration': data.get('duration'),  # minutes
        'quality': data.get('quality'),  # 'good', 'fair', 'poor'
        'notes': data.get('notes', ''),
        'created_at': datetime.utcnow().isoformat()
    }
    result = sleep_collection.insert_one(sleep_record)
    sleep_record['_id'] = str(result.inserted_id)
    return jsonify(sleep_record), 201

@app.route('/api/sleep/<sleep_id>', methods=['PUT'])
def update_sleep_record(sleep_id):
    data = request.json
    update_data = {}
    if 'end_time' in data:
        update_data['end_time'] = data['end_time']
    if 'duration' in data:
        update_data['duration'] = data['duration']
    if 'quality' in data:
        update_data['quality'] = data['quality']
    if 'notes' in data:
        update_data['notes'] = data['notes']
    
    result = sleep_collection.update_one(
        {'_id': ObjectId(sleep_id)},
        {'$set': update_data}
    )
    if result.modified_count:
        sleep_record = sleep_collection.find_one({'_id': ObjectId(sleep_id)})
        return jsonify(serialize_doc(sleep_record))
    return jsonify({'error': 'Sleep record not found'}), 404

@app.route('/api/sleep/<sleep_id>', methods=['DELETE'])
def delete_sleep_record(sleep_id):
    result = sleep_collection.delete_one({'_id': ObjectId(sleep_id)})
    if result.deleted_count:
        return jsonify({'message': 'Sleep record deleted'})
    return jsonify({'error': 'Sleep record not found'}), 404

# Growth endpoints
@app.route('/api/babies/<baby_id>/growth', methods=['GET'])
def get_growth_records(baby_id):
    growth_records = list(growth_collection.find({'baby_id': baby_id}).sort('date', -1))
    return jsonify(serialize_docs(growth_records))

@app.route('/api/babies/<baby_id>/growth', methods=['POST'])
def create_growth_record(baby_id):
    data = request.json
    growth_record = {
        'baby_id': baby_id,
        'date': data['date'],
        'weight': data.get('weight'),  # kg
        'height': data.get('height'),  # cm
        'head_circumference': data.get('head_circumference'),  # cm
        'notes': data.get('notes', ''),
        'created_at': datetime.utcnow().isoformat()
    }
    result = growth_collection.insert_one(growth_record)
    growth_record['_id'] = str(result.inserted_id)
    return jsonify(growth_record), 201

@app.route('/api/growth/<growth_id>', methods=['DELETE'])
def delete_growth_record(growth_id):
    result = growth_collection.delete_one({'_id': ObjectId(growth_id)})
    if result.deleted_count:
        return jsonify({'message': 'Growth record deleted'})
    return jsonify({'error': 'Growth record not found'}), 404

# Dashboard statistics
@app.route('/api/babies/<baby_id>/stats', methods=['GET'])
def get_stats(baby_id):
    today = datetime.utcnow().date().isoformat()
    
    # Today's counts
    today_feedings = feedings_collection.count_documents({
        'baby_id': baby_id,
        'timestamp': {'$regex': f'^{today}'}
    })
    
    today_diapers = diapers_collection.count_documents({
        'baby_id': baby_id,
        'timestamp': {'$regex': f'^{today}'}
    })
    
    # Last feeding
    last_feeding = feedings_collection.find_one(
        {'baby_id': baby_id},
        sort=[('timestamp', -1)]
    )
    
    # Last diaper
    last_diaper = diapers_collection.find_one(
        {'baby_id': baby_id},
        sort=[('timestamp', -1)]
    )
    
    # Last sleep
    last_sleep = sleep_collection.find_one(
        {'baby_id': baby_id},
        sort=[('start_time', -1)]
    )
    
    # Latest growth
    latest_growth = growth_collection.find_one(
        {'baby_id': baby_id},
        sort=[('date', -1)]
    )
    
    return jsonify({
        'today_feedings': today_feedings,
        'today_diapers': today_diapers,
        'last_feeding': serialize_doc(last_feeding) if last_feeding else None,
        'last_diaper': serialize_doc(last_diaper) if last_diaper else None,
        'last_sleep': serialize_doc(last_sleep) if last_sleep else None,
        'latest_growth': serialize_doc(latest_growth) if latest_growth else None
    })

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5001)
