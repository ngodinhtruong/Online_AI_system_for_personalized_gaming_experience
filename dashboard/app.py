from flask import Flask, jsonify, render_template
import psycopg2
import pandas as pd

app = Flask(__name__)

def get_conn():
    return psycopg2.connect(
        host="localhost",
        database="demo_kafka_db",
        user="admin",
        password="admin"
    )

@app.route("/")
def index():
    return render_template("dashboard.html")

@app.route("/api/metrics")
def metrics():
    conn = get_conn()

    total_kafka = pd.read_sql(
        "SELECT COUNT(*) AS v FROM player_input", conn
    ).v[0]

    kpi = pd.read_sql(
        """
        SELECT COUNT(*) AS total_predictions,
               COUNT(DISTINCT player_id) AS total_players
        FROM player_predictions
        """,
        conn
    ).iloc[0]


    conn.close()

    return jsonify({
        "total_input": int(total_kafka),
        "total_predictions": int(kpi.total_predictions),
        "total_players": int(kpi.total_players),
    })

@app.route("/api/timeline")
def timeline():
    conn = get_conn()

    input_ts = pd.read_sql(
        """
        SELECT date_trunc('second', created_at) AS t, COUNT(*) AS c
        FROM player_input
        WHERE created_at > now() - interval '2 minutes'
        GROUP BY t ORDER BY t
        """,
        conn
    )

    processed_ts = pd.read_sql(
        """
        SELECT date_trunc('second', created_at) AS t, COUNT(*) AS c
        FROM player_predictions
        WHERE created_at > now() - interval '2 minutes'
        GROUP BY t ORDER BY t
        """,
        conn
    )

    conn.close()

    df = (
        pd.merge(input_ts, processed_ts, on="t", how="outer", suffixes=("_in", "_out"))
        .fillna(0)
        .sort_values("t")
    )

    return jsonify({
        "time": df.t.astype(str).tolist(),
        "input": df.c_in.astype(int).tolist(),
        "processed": df.c_out.astype(int).tolist()
    })

@app.route("/api/users_by_label")
def users_by_label():
    conn = get_conn()

    df = pd.read_sql(
        """
        SELECT *
        FROM player_predictions
        ORDER BY created_at DESC
        LIMIT 1000
        """,
        conn
    )

    conn.close()

    if df.empty:
        return jsonify({})

    result = {}
    for label, g in df.groupby("predicted_label"):
        result[str(label)] = g.head(10).to_dict(orient="records")

    return jsonify(result)

@app.route("/api/label_stats")
def label_stats():
    conn = get_conn()

    df = pd.read_sql(
        """
        SELECT predicted_label, COUNT(*) AS cnt
        FROM player_predictions
        GROUP BY predicted_label
        """,
        conn
    )

    conn.close()

    return jsonify({
        "labels": df["predicted_label"].astype(str).tolist(),
        "counts": df["cnt"].astype(int).tolist()
    })

if __name__ == "__main__":
    app.run(debug=True)
