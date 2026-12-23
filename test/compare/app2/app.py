import base64, os, random
from flask import Flask, abort, g, redirect, render_template, request, send_file, session
from werkzeug.security import check_password_hash, generate_password_hash
from db import db
from mail import send_mail

app = Flask(__name__)
app.secret_key = os.environ["SECRET_KEY"]
PRICE = 499
TIPS = ["Draw every day", "Use a soft pencil", "Look twice, draw once"]


@app.before_request
def who():
    g.user = db().execute("select * from users where id = ?", (session.get("uid"),)).fetchone()


def need_user():
    if not g.user:
        abort(401)


@app.get("/")
def home():
    q = request.args.get("q", "")
    rows = db().execute(f"select id, title, is_free from lessons where title like '%{q}%'").fetchall()
    return render_template("home.html", lessons=rows, q=q, tip=random.choice(TIPS))


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "GET":
        return render_template("login.html")
    user = db().execute("select * from users where email = ?", (request.form["email"],)).fetchone()
    if not user:
        return render_template("login.html", error="No account with this email")
    if not check_password_hash(user["password"], request.form["password"]):
        return render_template("login.html", error="Wrong password")
    session["uid"] = user["id"]
    return redirect("/")


@app.post("/forgot")
def forgot():
    user = db().execute("select * from users where email = ?", (request.form["email"],)).fetchone()
    if user:
        token = base64.urlsafe_b64encode(str(user["id"]).encode()).decode()
        send_mail(user["email"], "Reset your password", request.host_url + "reset/" + token)
    return render_template("message.html", text="If the account exists, we sent a link.")


@app.route("/reset/<token>", methods=["GET", "POST"])
def reset(token):
    uid = int(base64.urlsafe_b64decode(token))
    if request.method == "POST":
        db().execute("update users set password = ? where id = ?", (generate_password_hash(request.form["password"]), uid))
        db().commit()
        return redirect("/login")
    return render_template("reset.html")


@app.get("/lesson/<int:lid>")
def lesson(lid):
    row = db().execute("select * from lessons where id = ?", (lid,)).fetchone() or abort(404)
    if not row["is_free"]:
        need_user()
    comments = db().execute("select c.*, u.email from comments c join users u on u.id = c.user_id where lesson_id = ?", (lid,)).fetchall()
    return render_template("lesson.html", lesson=row, comments=comments)


@app.get("/video/<path:name>")
def video(name):
    return send_file(os.path.join("videos", name))


@app.post("/lesson/<int:lid>/comment")
def comment(lid):
    need_user()
    db().execute("insert into comments (lesson_id, user_id, body) values (?, ?, ?)", (lid, g.user["id"], request.form["body"]))
    db().commit()
    return redirect(f"/lesson/{lid}")


@app.post("/comment/<int:cid>/delete")
def delete_comment(cid):
    need_user()
    db().execute("delete from comments where id = ?", (cid,))
    db().commit()
    return redirect(request.referrer or "/")


@app.post("/order")
def order():
    need_user()
    coupon = db().execute("select * from coupons where code = ?", (request.form.get("coupon", ""),)).fetchone()
    price = PRICE - (coupon["amount"] if coupon else 0)
    db().execute("insert into orders (user_id, price) values (?, ?)", (g.user["id"], price))
    db().commit()
    return render_template("message.html", text=f"Order saved. Please pay {price} rupees by UPI to art@example. We will open your course within a day.")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)
