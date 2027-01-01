# to do list 
'''
create *
update *
delete *
read *
completed or not *
search for tasks *

signup*
login*
profile*
logout*

'''


import os
import shutil

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile, status
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from database import Base, engine, SessionLocal, ToDo, User
from fastapi.middleware.cors import CORSMiddleware
from pymodels import LoginModel, TodoModel, SignUpModel, create_token, decode_token, hash_password, verify_password



app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://to-doapp-beta-ten.vercel.app",
                   "http://127.0.0.1:5500"],  # Development only
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
) 

Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()




# Authentication

@app.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(data : SignUpModel, db : Session = Depends(get_db)):

    try:
        user_data = db.query(User).filter(User.username == data.username).first()
        if user_data :
            raise HTTPException(
    status_code=409,
    detail="Username already exists"
)
        
        hashed_password = hash_password(data.password)
        user_dict = data.model_dump(exclude={"password"})
        user_dict["password"] = hashed_password
        # data.password = hash_password(data.password)
        userdata = User(**user_dict)
        
        db.add(userdata)
        db.commit()
        db.refresh(userdata)

        return {
            "status": "success",
            "message": "User created successfully",
            "user": userdata.username
        }
    except HTTPException:
        raise

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Username already exists"
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database error occurred"
        )

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Internal server error"
        )




@app.post("/login")
def login_user(data : LoginModel, db : Session = Depends(get_db)):
    user_record = db.query(User).filter(data.username == User.username).first()
    if user_record == None:
        raise HTTPException(401, "Invalid username or password")

    check_pass = verify_password(data.password, user_record.password)
    print(check_pass)
    if not check_pass:
        raise HTTPException(401, "Invalid  or password")

    token = create_token({
        "sub" : str(user_record.id)
    })

    return {
        "token":token
    }






@app.post("/todo")
def create_todo(data : TodoModel, user = Depends(decode_token), db : Session = Depends(get_db)):
    
    print(user)
    todo = ToDo(title=data.message,user_id=user, completed=data.completed)

    db.add(todo)
    db.commit()
    

    return {
        "status" : "success",
        "id" : user
        }
    

@app.get("/todo/{id}")
def get_todo(id : int, user = Depends(decode_token), db : Session = Depends(get_db)):
    
    data = db.query(ToDo).filter(ToDo.id == id, ToDo.user_id == user).first()
    # data = db.get(ToDo, id)
    print(data)
    if not data:
        raise HTTPException(status_code=404, detail="Todo not found")

    return {
        "id" : data.id,
        "title" : data.title,
        "completed" : data.completed
    }

    
@app.get("/todos")
def get_all_todo(user = Depends(decode_token), db : Session = Depends(get_db)):
    
    data = db.query(ToDo).filter(ToDo.user_id == user).all()

    dataresponse = []

    for value in data:
        dataresponse.append({
            "id": value.id,
            "title": value.title,
            "completed" : value.completed
        })

    return dataresponse

        

@app.delete("/todo/{id}")
def delete_todo(id : int, user = Depends(decode_token), db : Session = Depends(get_db)):
    
    todo = db.query(ToDo).filter(ToDo.id == id, ToDo.user_id == user).first()


    if not todo:
        raise HTTPException(status_code=404, detail="Todo not found")
    
    db.delete(todo)
    db.commit()
    

    return {"success": True, "message": "Todo deleted"}


@app.patch("/todo/{id}")
def update_todo(id : int, data : TodoModel, user = Depends(decode_token), db : Session = Depends(get_db)):
    
    todo = db.query(ToDo).filter(ToDo.id == id, ToDo.user_id == user).first()

    if not todo:
        raise HTTPException(status_code=404, detail="Todo not found")
    
    if data.message is not None:
        todo.title = data.message

    if data.completed is not None:
        todo.completed = data.completed

    db.commit()

    return {"message":"updated!"}



def create_uploads():
    os.makedirs("uploads", exist_ok=True)
create_uploads()

app.mount(
    "/files",
    StaticFiles(directory="uploads"),
    name="files"
)

@app.post("/upload")
def upload_profile(
    file: UploadFile = File(...),
    user = Depends(decode_token),
    db: Session = Depends(get_db)
):
    if not os.path.exists("uploads"):
        create_uploads()
    user_record = db.get(User, user)

    if not user_record:
        raise HTTPException(404, "User not found")
    
    # Validate file type
    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise HTTPException(400, "Only image files allowed")

    file.filename = str(user) + "." + file.filename.split(".")[1]

    try:
        with open("uploads/" + file.filename, "wb") as f:
            shutil.copyfileobj(file.file, f)

        user_record.profile_image = file.filename
        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(500, "Upload failed")

    return {
        "status":"uploaded!!!",
        "file":file.filename}

URL = "https://taskflow-api-yues.onrender.com/files/"
@app.get("/profile")
def my_profile(user = Depends(decode_token), db : Session = Depends(get_db)):
    user_details = db.get(User,user)

    if user_details is None:
        raise HTTPException(status_code=404, detail="User Not found")

    return {
        "status" : "success",
        "user_details" : {
            "id" : user_details.id,
            "firstname" : user_details.firstname,
            "lastname" : user_details.lastname,
            "username" : user_details.username,
            "email" : user_details.email,
            "account_creation" : user_details.acc_created,
            "profile_image" : f"{URL}{user_details.profile_image}"
        }
    }


