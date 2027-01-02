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

from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile, status
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from database import ToDo, User, get_db
from fastapi.middleware.cors import CORSMiddleware
from pymodels import LoginModel, TodoModel, SignUpModel, UserForm, create_token, decode_token, hash_password, verify_password



app = FastAPI(
    swagger_ui_parameters={
        "persistAuthorization": True
    }
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://to-doapp-beta-ten.vercel.app",
                   "http://127.0.0.1:5500"],  # Development only
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
) 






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

    user_record = None

    if data.username:
        user_record = db.query(User).filter(User.username == data.username).first()

    if data.email:
        user_record = db.query(User).filter(User.email == data.email).first()

    if user_record is None:
        raise HTTPException(401, "Invalid username or email")

    check_pass = verify_password(data.password, user_record.password)
    
    if not check_pass:
        raise HTTPException(401, "Invalid password")

    token = create_token({
        "sub" : str(user_record.id)
    })

    return {
        "token":token
    }



# ------------ Profile section -----------------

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



@app.post("/profile-update", status_code=201)
def profile_update(userform : UserForm, user = Depends(decode_token), db : Session = Depends(get_db)):
    user_record = db.query(User).filter(User.id == user).first()

    if not user_record:
        raise HTTPException(status_code=404, detail="User Not found")
    
    if userform.firstname is not None:
        user_record.firstname = userform.firstname.title()
    if userform.lastname is not None:
        user_record.lastname = userform.lastname.title()

    if userform.username is not None:
        user_exist = db.query(User).filter(User.username == userform.username).first()
        if user_exist:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username already exists")
        user_record.username = userform.username


    try:
        db.commit()
        db.refresh(user_record)

        return {
            "message": "Profile updated successfully",
            "firstname": user_record.firstname,
            "lastname": user_record.lastname,
            "username": user_record.username
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Profile update failed"
        )

# ----------------- To do list section


@app.post("/todo")
def create_todo(data : TodoModel, user = Depends(decode_token), db : Session = Depends(get_db)):
    
    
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
    
    if not data:
        raise HTTPException(status_code=404, detail="Todo not found")

    return {
        "id" : data.id,
        "title" : data.title,
        "completed" : data.completed
    }

    
@app.get("/todos")
def get_all_todo(page : int = Query(1, ge=1), limit : int = Query(5, ge=1, le=10), order: str = Query("asc", pattern="^(asc|desc)$"), user = Depends(decode_token), db : Session = Depends(get_db)):
    
    total = db.query(ToDo).filter(ToDo.user_id == user).count()

    start = (page - 1) * limit
    query = db.query(ToDo).filter(ToDo.user_id == user)

    if order == "desc":
        query = query.order_by(ToDo.id.desc())
    else:
        query = query.order_by(ToDo.id.asc())

    
    data = query.offset(start).limit(limit).all()


    return {
        "Total":total,
        "page": page,
        "limit": limit,
        "order" : order,
        "Todos":data
        }

        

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


