.class public Lcom/hierro/gym/Bridge;
.super Ljava/lang/Object;
.source "Bridge.java"


# instance fields
.field private final act:Lcom/hierro/gym/MainActivity;


# direct methods
.method public constructor <init>(Lcom/hierro/gym/MainActivity;)V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lcom/hierro/gym/Bridge;->act:Lcom/hierro/gym/MainActivity;

    return-void
.end method


# virtual methods
.method public save(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
    .locals 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    # solo copias (.json) y series (.csv)
    const-string v0, "application/json"

    invoke-virtual {v0, p2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v0

    if-nez v0, :cond_ok

    const-string v0, "text/csv"

    invoke-virtual {v0, p2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v0

    if-nez v0, :cond_ok

    return-void

    :cond_ok
    new-instance v0, Lcom/hierro/gym/Op;

    invoke-direct {v0}, Lcom/hierro/gym/Op;-><init>()V

    iget-object v1, p0, Lcom/hierro/gym/Bridge;->act:Lcom/hierro/gym/MainActivity;

    iput-object v1, v0, Lcom/hierro/gym/Op;->act:Lcom/hierro/gym/MainActivity;

    const/4 v2, 0x1

    iput v2, v0, Lcom/hierro/gym/Op;->code:I

    iput-object p1, v0, Lcom/hierro/gym/Op;->name:Ljava/lang/String;

    iput-object p2, v0, Lcom/hierro/gym/Op;->mime:Ljava/lang/String;

    iput-object p3, v0, Lcom/hierro/gym/Op;->data:Ljava/lang/String;

    invoke-virtual {v1, v0}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V

    return-void
.end method

.method public bars(Z)V
    .locals 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    new-instance v0, Lcom/hierro/gym/Op;

    invoke-direct {v0}, Lcom/hierro/gym/Op;-><init>()V

    iget-object v1, p0, Lcom/hierro/gym/Bridge;->act:Lcom/hierro/gym/MainActivity;

    iput-object v1, v0, Lcom/hierro/gym/Op;->act:Lcom/hierro/gym/MainActivity;

    const/4 v2, 0x2

    iput v2, v0, Lcom/hierro/gym/Op;->code:I

    iput-boolean p1, v0, Lcom/hierro/gym/Op;->flag:Z

    invoke-virtual {v1, v0}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V

    return-void
.end method

# Recordatorios: guarda los datos y reprograma la alarma diaria (ver Rem.smali)
.method public remind(ZIILjava/lang/String;Ljava/lang/String;)V
    .locals 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    :try_start_0
    iget-object v0, p0, Lcom/hierro/gym/Bridge;->act:Lcom/hierro/gym/MainActivity;

    invoke-virtual {v0}, Landroid/content/Context;->getApplicationContext()Landroid/content/Context;

    move-result-object v0

    const-string v1, "hercules"

    const/4 v2, 0x0

    invoke-virtual {v0, v1, v2}, Landroid/content/Context;->getSharedPreferences(Ljava/lang/String;I)Landroid/content/SharedPreferences;

    move-result-object v1

    invoke-interface {v1}, Landroid/content/SharedPreferences;->edit()Landroid/content/SharedPreferences$Editor;

    move-result-object v1

    const-string v2, "on"

    invoke-interface {v1, v2, p1}, Landroid/content/SharedPreferences$Editor;->putBoolean(Ljava/lang/String;Z)Landroid/content/SharedPreferences$Editor;

    const-string v2, "h"

    invoke-interface {v1, v2, p2}, Landroid/content/SharedPreferences$Editor;->putInt(Ljava/lang/String;I)Landroid/content/SharedPreferences$Editor;

    const-string v2, "m"

    invoke-interface {v1, v2, p3}, Landroid/content/SharedPreferences$Editor;->putInt(Ljava/lang/String;I)Landroid/content/SharedPreferences$Editor;

    const-string v2, "titles"

    invoke-interface {v1, v2, p4}, Landroid/content/SharedPreferences$Editor;->putString(Ljava/lang/String;Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;

    const-string v2, "done"

    invoke-interface {v1, v2, p5}, Landroid/content/SharedPreferences$Editor;->putString(Ljava/lang/String;Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;

    invoke-interface {v1}, Landroid/content/SharedPreferences$Editor;->commit()Z

    invoke-static {v0}, Lcom/hierro/gym/Rem;->schedule(Landroid/content/Context;)V
    :try_end_0
    .catch Ljava/lang/Exception; {:try_start_0 .. :try_end_0} :catch_0

    return-void

    :catch_0
    move-exception v0

    return-void
.end method

# Pide el permiso de notificaciones (Android 13+); responde con window.hierroNotif(ok)
.method public askNotify()V
    .locals 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    new-instance v0, Lcom/hierro/gym/Op;

    invoke-direct {v0}, Lcom/hierro/gym/Op;-><init>()V

    iget-object v1, p0, Lcom/hierro/gym/Bridge;->act:Lcom/hierro/gym/MainActivity;

    iput-object v1, v0, Lcom/hierro/gym/Op;->act:Lcom/hierro/gym/MainActivity;

    const/4 v2, 0x4

    iput v2, v0, Lcom/hierro/gym/Op;->code:I

    invoke-virtual {v1, v0}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V

    return-void
.end method

.method public keepOn(Z)V
    .locals 3
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    new-instance v0, Lcom/hierro/gym/Op;

    invoke-direct {v0}, Lcom/hierro/gym/Op;-><init>()V

    iget-object v1, p0, Lcom/hierro/gym/Bridge;->act:Lcom/hierro/gym/MainActivity;

    iput-object v1, v0, Lcom/hierro/gym/Op;->act:Lcom/hierro/gym/MainActivity;

    const/4 v2, 0x3

    iput v2, v0, Lcom/hierro/gym/Op;->code:I

    iput-boolean p1, v0, Lcom/hierro/gym/Op;->flag:Z

    invoke-virtual {v1, v0}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V

    return-void
.end method
