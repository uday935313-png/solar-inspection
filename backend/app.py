from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from ultralytics import YOLO
import os
import cv2


app = Flask(__name__)
CORS(app)


# Folders
UPLOAD_FOLDER = "uploads"
RESULT_FOLDER = "results"


os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(RESULT_FOLDER, exist_ok=True)


# Load YOLO model
model = YOLO("models/best.pt")


print("🔥 Solar YOLO Model Loaded")
print("Classes:", model.names)



# Home API
@app.route("/")
def home():

    return jsonify({
        "status": "Solar AI Backend Running",
        "model": "YOLOv8 Active"
    })




# Send detected images to frontend
@app.route("/results/<filename>")
def get_result(filename):

    return send_from_directory(
        RESULT_FOLDER,
        filename
    )






# Detection API
@app.route("/detect", methods=["POST"])
def detect():


    if "image" not in request.files:

        return jsonify({

            "defect": "No image uploaded",

            "confidence": 0

        })




    file = request.files["image"]



    image_path = os.path.join(
        UPLOAD_FOLDER,
        file.filename
    )



    file.save(image_path)




    # YOLO Prediction
    results = model(
        image_path,
        conf=0.35
    )



    detections = []



    for r in results:


        # Create bounding box image

        detected_image = r.plot()



        output_path = os.path.join(
            RESULT_FOLDER,
            file.filename
        )



        cv2.imwrite(
            output_path,
            detected_image
        )




        for box in r.boxes:


            class_id = int(
                box.cls[0]
            )


            confidence = float(
                box.conf[0]
            )



            detections.append({

                "name":
                model.names[class_id],


                "confidence":
                round(
                    confidence * 100,
                    2
                )

            })







    # If no damage detected

    if len(detections) == 0:


        return jsonify({


            "defect":
            "No defect detected",


            "confidence":
            0,


            "image":
            "http://127.0.0.1:5000/results/"
            + file.filename

        })







    # Highest confidence detection

    best = max(

        detections,

        key=lambda x:
        x["confidence"]

    )






    return jsonify({


        "defect":
        best["name"],


        "confidence":
        best["confidence"],


        "image":
        "http://127.0.0.1:5000/results/"
        + file.filename

    })







if __name__ == "__main__":


    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )