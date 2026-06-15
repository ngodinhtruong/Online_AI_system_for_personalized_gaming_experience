<<<<<<< HEAD
# Online_AI_system_for_personalized_gaming_experience
=======
### 1. Tạo và kích hoạt virtual environment
```bash
python -m venv .venv
.venv\Scripts\activate  # Windows
```

### 2. Cài đặt Python packages
```bash
pip install -r requirements.txt
```

### 3. Khởi động các service bằng Docker Compose
```bash
docker-compose up -d
```
- **Sau khi chạy bước 3 thực hiện đưa data vào database chạy:** `data_ingestion.py`

### 4. Cài đặt Thunder Client extension trên VS Code
- Vào Extensions, tìm "Thunder Client" và cài đặt

### 5. Gửi request tạo connector đến Kafka Connect
- Mở Thunder Client, gửi POST tới `http://localhost:8083/connectors` với body dạng JSON:

- **Gửi bảng players là data dùng để train model**
- **Gửi bảng player_input là data dùng để streaming**

#### Connector cho bảng `players`
```json
{
  "name": "data_train",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "database.hostname": "db",
    "database.port": "5432",
    "database.user": "admin",
    "database.password": "admin",
    "database.dbname": "demo_kafka_db",
    "topic.prefix": "spark",
    "plugin.name": "pgoutput",
    "database.server.name": "data_train",
    "slot.name": "data_train",
    "table.include.list": "public.players",
    "snapshot.mode": "initial",
    "key.converter": "org.apache.kafka.connect.json.JsonConverter",
    "value.converter": "org.apache.kafka.connect.json.JsonConverter",
    "key.converter.schemas.enable": "false",
    "value.converter.schemas.enable": "false",
    "transforms": "unwrap",
    "transforms.unwrap.type": "io.debezium.transforms.ExtractNewRecordState",
    "transforms.unwrap.drop.tombstones": "true",
    "transforms.unwrap.delete.handling.mode": "drop"
  }
}
```

#### Connector cho bảng `player_input`
```json
{
  "name": "data_ingestion",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "database.hostname": "db",
    "database.port": "5432",
    "database.user": "admin",
    "database.password": "admin",
    "database.dbname": "demo_kafka_db",
    "topic.prefix": "spark",
    "plugin.name": "pgoutput",
    "database.server.name": "data_ingestion",
    "slot.name": "data_ingestion",
    "table.include.list": "public.player_input",
    "snapshot.mode": "initial",
    "key.converter": "org.apache.kafka.connect.json.JsonConverter",
    "value.converter": "org.apache.kafka.connect.json.JsonConverter",
    "key.converter.schemas.enable": "false",
    "value.converter.schemas.enable": "false",
    "transforms": "unwrap",
    "transforms.unwrap.type": "io.debezium.transforms.ExtractNewRecordState",
    "transforms.unwrap.drop.tombstones": "true",
    "transforms.unwrap.delete.handling.mode": "drop"
  }
}
```

### 6. Kiểm tra UI Kafka
- Truy cập Kafka UI (ví dụ: http://localhost:18080 hoặc port bạn cấu hình) để kiểm tra các topic đã nhận dữ liệu.

### 7. Huấn luyện mô hình RandomForest
- Chạy notebook `pyspark-randomforest.ipynb` để huấn luyện và lưu model.

`Sau khi chạy xong train model`
### 8. Chạy streaming dự đoán realtime
- Chạy notebook `pyspark-streaming.ipynb` để đọc dữ liệu từ Kafka, dự đoán và ghi kết quả về PostgreSQL.

### 9. Chạy dashboard Flask
```bash
cd dashboard
python app.py
```
### 10. Chạy demo data
- chạy `data_ingestion_demo.py` để demo streaming data


## Thư mục & file chính
- `data_ingestion.py`, `data_ingestion_demo.py`: Script ingest dữ liệu
- `pyspark-randomforest.ipynb`: Huấn luyện model
- `pyspark-streaming.ipynb`: Dự đoán realtime
- `dashboard/app.py`: Dashboard Flask
- `docker-compose.yml`, `DockerFile`: Cấu hình Docker
- `requirements.txt`: Python dependencies
>>>>>>> 1fd3a4ccc3417a56e60bcebd4a40ed52bad17846
