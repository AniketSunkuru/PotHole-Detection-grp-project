import sys
import os
import json
import cv2
import numpy as np
from tensorflow.keras.models import load_model

# Class information
CLASS_NAMES = ['good', 'poor', 'satisfactory', 'very_poor']
CLASS_INFO = {
    'good': {
        'label': 'Good',
        'description': 'Excellent road condition - No maintenance needed',
        'status': 'excellent',
        'emoji': '✅',
        'color': '#28a745'
    },
    'satisfactory': {
        'label': 'Satisfactory',
        'description': 'Adequate condition - Minor maintenance recommended',
        'status': 'adequate',
        'emoji': '⚠️',
        'color': '#ffc107'
    },
    'poor': {
        'label': 'Poor',
        'description': 'Poor condition - Maintenance required soon',
        'status': 'warning',
        'emoji': '⚠️',
        'color': '#fd7e14'
    },
    'very_poor': {
        'label': 'Very Poor',
        'description': 'Critical condition - Urgent repairs needed',
        'status': 'critical',
        'emoji': '🚨',
        'color': '#dc3545'
    }
}

def predict_road_condition(image_path):
    try:
        # Load model from the script directory
        script_dir = os.path.dirname(os.path.abspath(__file__))
        model_path = os.path.join(script_dir, "pothole_mobilenetv2_model.h5")
        model = load_model(model_path)
        
        # Read image
        img = cv2.imread(image_path)
        if img is None:
            return None, "Invalid image format"
        
        # Preprocess
        img_resized = cv2.resize(img, (224, 224))
        img_normalized = img_resized / 255.0
        img_input = np.expand_dims(img_normalized, axis=0)
        
        # Predict
        preds = model.predict(img_input, verbose=0)
        class_index = np.argmax(preds)
        confidence = float(preds[0][class_index] * 100)
        
        predicted_class = CLASS_NAMES[class_index]
        
        # Get all predictions
        all_preds = {}
        for i, class_name in enumerate(CLASS_NAMES):
            all_preds[class_name] = float(round(preds[0][i] * 100, 2))
        
        result = {
            'predicted_class': predicted_class,
            'confidence': round(confidence, 2),
            'all_predictions': all_preds,
            'class_info': CLASS_INFO[predicted_class]
        }
        
        return result, None
    
    except Exception as e:
        return None, str(e)

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({'error': 'No image path provided'}))
        sys.exit(1)
    
    image_path = sys.argv[1]
    result, error = predict_road_condition(image_path)
    
    if error:
        print(json.dumps({'error': error}))
        sys.exit(1)
    
    print(json.dumps(result))
