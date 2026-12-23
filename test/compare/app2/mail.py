import os, smtplib
from email.message import EmailMessage

def send_mail(to, subject, text):
    m = EmailMessage(); m["To"], m["From"], m["Subject"] = to, os.environ["MAIL_FROM"], subject
    m.set_content(text)
    with smtplib.SMTP_SSL(os.environ["MAIL_HOST"]) as s:
        s.login(os.environ["MAIL_USER"], os.environ["MAIL_PASSWORD"]); s.send_message(m)
