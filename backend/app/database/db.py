import os
import mysql.connector

def get_connection():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="m@niharini2529",
        database="hr_ai_db"
    )