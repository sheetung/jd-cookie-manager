"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { 
  Cookie, Mail, Settings, RefreshCw, Plus, Trash2, Edit, Bell, 
  CheckCircle, XCircle, AlertTriangle, Clock, Send, Eye, EyeOff,
  Server, User, Calendar, Activity
} from "lucide-react";

// 类型定义
interface JDCookie {
  id: string;
  ptPin: string;
  ptKey: string;
  qlEnvId: string | null;
  nickname: string | null;
  status: string;
  lastCheckTime: string | null;
  lastUpdateTime: string | null;
  expireTime: string | null;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
  notifications?: NotificationBinding[];
}

interface EmailConfig {
  id: string;
  name: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  fromEmail: string;
  fromName: string | null;
  useTLS: boolean;
  isActive: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

interface NotificationBinding {
  id: string;
  cookieId: string;
  email: string;
  notifyOnInvalid: boolean;
  notifyOnExpiring: boolean;
  notifyOnUpdate: boolean;
  isActive: boolean;
}

interface QinglongConfig {
  id: string;
  name: string;
  host: string;
  clientId: string;
  clientSecret: string;
  isActive: boolean;
}

interface CookieCheckLog {
  id: string;
  cookieId: string;
  status: string;
  message: string | null;
  checkedAt: string;
}

interface CookieUpdateLog {
  id: string;
  cookieId: string;
  oldStatus: string | null;
  newStatus: string | null;
  success: boolean;
  message: string | null;
  clientIp: string | null;
  updatedAt: string;
}

interface NotificationLog {
  id: string;
  type: string;
  recipient: string;
  subject: string | null;
  content: string;
  status: string;
  errorMessage: string | null;
  sentAt: string | null;
  createdAt: string;
}

// 状态映射
const statusMap: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  valid: { label: "有效", color: "bg-green-500", icon: <CheckCircle className="w-4 h-4" /> },
  invalid: { label: "无效", color: "bg-red-500", icon: <XCircle className="w-4 h-4" /> },
  expired: { label: "已过期", color: "bg-yellow-500", icon: <AlertTriangle className="w-4 h-4" /> },
  unknown: { label: "未知", color: "bg-gray-500", icon: <Clock className="w-4 h-4" /> },
};

export default function JDCookieManager() {
  // 状态管理
  const [activeTab, setActiveTab] = useState("cookies");
  const [cookies, setCookies] = useState<JDCookie[]>([]);
  const [emailConfigs, setEmailConfigs] = useState<EmailConfig[]>([]);
  const [qlConfigs, setQlConfigs] = useState<QinglongConfig[]>([]);
  const [checkLogs, setCheckLogs] = useState<CookieCheckLog[]>([]);
  const [updateLogs, setUpdateLogs] = useState<CookieUpdateLog[]>([]);
  const [notificationLogs, setNotificationLogs] = useState<NotificationLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // 对话框状态
  const [showAddCookie, setShowAddCookie] = useState(false);
  const [showAddEmail, setShowAddEmail] = useState(false);
  const [showAddQL, setShowAddQL] = useState(false);
  const [showNotificationBinding, setShowNotificationBinding] = useState(false);
  const [showUpdateCookie, setShowUpdateCookie] = useState(false);
  const [selectedCookie, setSelectedCookie] = useState<JDCookie | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string } | null>(null);

  // 表单状态
  const [cookieForm, setCookieForm] = useState({ ptPin: "", ptKey: "", nickname: "", remark: "" });
  const [emailForm, setEmailForm] = useState({ 
    name: "", smtpHost: "", smtpPort: 465, smtpUser: "", smtpPass: "", 
    fromEmail: "", fromName: "", useTLS: true 
  });
  const [qlForm, setQlForm] = useState({ name: "", host: "", clientId: "", clientSecret: "" });
  const [notificationForm, setNotificationForm] = useState({
    email: "",
    notifyOnInvalid: true,
    notifyOnExpiring: true,
    notifyOnUpdate: true
  });
  const [updateCookieForm, setUpdateCookieForm] = useState({ ptKey: "" });

  // 获取数据
  const fetchCookies = async () => {
    try {
      const res = await fetch("/api/cookies");
      const data = await res.json();
      if (data.success) {
        setCookies(data.data);
      }
    } catch {
      toast.error("获取Cookie列表失败");
    }
  };

  const fetchEmailConfigs = async () => {
    try {
      const res = await fetch("/api/email-configs");
      const data = await res.json();
      if (data.success) {
        setEmailConfigs(data.data);
      }
    } catch {
      toast.error("获取邮件配置失败");
    }
  };

  const fetchQLConfigs = async () => {
    try {
      const res = await fetch("/api/qinglong-configs");
      const data = await res.json();
      if (data.success) {
        setQlConfigs(data.data);
      }
    } catch {
      toast.error("获取青龙配置失败");
    }
  };

  const fetchLogs = async () => {
    try {
      const [checkRes, updateRes, notifyRes] = await Promise.all([
        fetch("/api/logs/check"),
        fetch("/api/logs/update"),
        fetch("/api/logs/notification")
      ]);
      const [checkData, updateData, notifyData] = await Promise.all([
        checkRes.json(),
        updateRes.json(),
        notifyRes.json()
      ]);
      if (checkData.success) setCheckLogs(checkData.data);
      if (updateData.success) setUpdateLogs(updateData.data);
      if (notifyData.success) setNotificationLogs(notifyData.data);
    } catch {
      toast.error("获取日志失败");
    }
  };

  useEffect(() => {
    fetchCookies();
    fetchEmailConfigs();
    fetchQLConfigs();
    fetchLogs();
  }, []);

  // Cookie 操作
  const handleAddCookie = async () => {
    if (!cookieForm.ptPin || !cookieForm.ptKey) {
      toast.error("请填写 ptPin 和 ptKey");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/cookies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cookieForm)
      });
      const data = await res.json();
      if (data.success) {
        toast.success("添加成功");
        setShowAddCookie(false);
        setCookieForm({ ptPin: "", ptKey: "", nickname: "", remark: "" });
        fetchCookies();
      } else {
        toast.error(data.message || "添加失败");
      }
    } catch {
      toast.error("添加失败");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCookie = async () => {
    if (!selectedCookie || !updateCookieForm.ptKey) {
      toast.error("请填写新的 Cookie 值");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/cookies/${selectedCookie.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ptKey: updateCookieForm.ptKey })
      });
      const data = await res.json();
      if (data.success) {
        toast.success("更新成功");
        setShowUpdateCookie(false);
        setUpdateCookieForm({ ptKey: "" });
        fetchCookies();
        fetchLogs();
      } else {
        toast.error(data.message || "更新失败");
      }
    } catch {
      toast.error("更新失败");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCookie = async () => {
    if (!deleteTarget || deleteTarget.type !== "cookie") return;
    setLoading(true);
    try {
      const res = await fetch(`/api/cookies/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        toast.success("删除成功");
        fetchCookies();
      } else {
        toast.error(data.message || "删除失败");
      }
    } catch {
      toast.error("删除失败");
    } finally {
      setLoading(false);
      setDeleteTarget(null);
    }
  };

  const handleCheckCookie = async (cookieId: string) => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/cookies/${cookieId}/check`, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        toast.success(`检测完成：${data.data.status === "valid" ? "有效" : data.data.status === "invalid" ? "无效" : "未知"}`);
        fetchCookies();
        fetchLogs();
      } else {
        toast.error(data.message || "检测失败");
      }
    } catch {
      toast.error("检测失败");
    } finally {
      setRefreshing(false);
    }
  };

  const handleCheckAllCookies = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/cookies/check-all", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        toast.success(`批量检测完成，有效: ${data.data.valid}，无效: ${data.data.invalid}`);
        fetchCookies();
        fetchLogs();
      } else {
        toast.error(data.message || "批量检测失败");
      }
    } catch {
      toast.error("批量检测失败");
    } finally {
      setRefreshing(false);
    }
  };

  // 邮件配置操作
  const handleAddEmailConfig = async () => {
    if (!emailForm.smtpHost || !emailForm.smtpUser || !emailForm.smtpPass || !emailForm.fromEmail) {
      toast.error("请填写必要的邮件配置");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/email-configs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(emailForm)
      });
      const data = await res.json();
      if (data.success) {
        toast.success("添加成功");
        setShowAddEmail(false);
        setEmailForm({ 
          name: "", smtpHost: "", smtpPort: 465, smtpUser: "", smtpPass: "", 
          fromEmail: "", fromName: "", useTLS: true 
        });
        fetchEmailConfigs();
      } else {
        toast.error(data.message || "添加失败");
      }
    } catch {
      toast.error("添加失败");
    } finally {
      setLoading(false);
    }
  };

  const handleTestEmail = async (configId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/email-configs/${configId}/test`, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        toast.success("测试邮件发送成功");
      } else {
        toast.error(data.message || "测试邮件发送失败");
      }
    } catch {
      toast.error("测试邮件发送失败");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmailConfig = async () => {
    if (!deleteTarget || deleteTarget.type !== "email") return;
    setLoading(true);
    try {
      const res = await fetch(`/api/email-configs/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        toast.success("删除成功");
        fetchEmailConfigs();
      } else {
        toast.error(data.message || "删除失败");
      }
    } catch {
      toast.error("删除失败");
    } finally {
      setLoading(false);
      setDeleteTarget(null);
    }
  };

  // 青龙配置操作
  const handleAddQLConfig = async () => {
    if (!qlForm.host || !qlForm.clientId || !qlForm.clientSecret) {
      toast.error("请填写必要的青龙配置");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/qinglong-configs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(qlForm)
      });
      const data = await res.json();
      if (data.success) {
        toast.success("添加成功");
        setShowAddQL(false);
        setQlForm({ name: "", host: "", clientId: "", clientSecret: "" });
        fetchQLConfigs();
      } else {
        toast.error(data.message || "添加失败");
      }
    } catch {
      toast.error("添加失败");
    } finally {
      setLoading(false);
    }
  };

  const handleSyncFromQL = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/qinglong-configs/sync", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        toast.success(`同步完成，新增: ${data.data.added}，更新: ${data.data.updated}`);
        fetchCookies();
      } else {
        toast.error(data.message || "同步失败");
      }
    } catch {
      toast.error("同步失败");
    } finally {
      setRefreshing(false);
    }
  };

  // 通知绑定操作
  const handleAddNotification = async () => {
    if (!selectedCookie || !notificationForm.email) {
      toast.error("请填写邮箱地址");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cookieId: selectedCookie.id,
          ...notificationForm
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success("绑定成功");
        setShowNotificationBinding(false);
        setNotificationForm({
          email: "",
          notifyOnInvalid: true,
          notifyOnExpiring: true,
          notifyOnUpdate: true
        });
        fetchCookies();
      } else {
        toast.error(data.message || "绑定失败");
      }
    } catch {
      toast.error("绑定失败");
    } finally {
      setLoading(false);
    }
  };

  // 格式化时间
  const formatTime = (time: string | null) => {
    if (!time) return "-";
    return new Date(time).toLocaleString("zh-CN");
  };

  // 状态徽章
  const StatusBadge = ({ status }: { status: string }) => {
    const info = statusMap[status] || statusMap.unknown;
    return (
      <Badge variant="outline" className="gap-1">
        {info.icon}
        {info.label}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Cookie className="w-8 h-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">京东 Cookie 管理系统</h1>
                <p className="text-sm text-muted-foreground">管理和监控京东账号 Cookie 状态</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleSyncFromQL} disabled={refreshing}>
                <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
                从青龙同步
              </Button>
              <Button onClick={handleCheckAllCookies} disabled={refreshing}>
                <Activity className="w-4 h-4 mr-2" />
                批量检测
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="cookies" className="gap-2">
              <Cookie className="w-4 h-4" />
              Cookie 管理
            </TabsTrigger>
            <TabsTrigger value="email" className="gap-2">
              <Mail className="w-4 h-4" />
              邮件配置
            </TabsTrigger>
            <TabsTrigger value="qinglong" className="gap-2">
              <Server className="w-4 h-4" />
              青龙面板
            </TabsTrigger>
            <TabsTrigger value="logs" className="gap-2">
              <Clock className="w-4 h-4" />
              操作日志
            </TabsTrigger>
          </TabsList>

          {/* Cookie 管理标签页 */}
          <TabsContent value="cookies">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Cookie 列表</CardTitle>
                    <CardDescription>管理所有京东账号 Cookie</CardDescription>
                  </div>
                  <Dialog open={showAddCookie} onOpenChange={setShowAddCookie}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="w-4 h-4 mr-2" />
                        添加 Cookie
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>添加京东 Cookie</DialogTitle>
                        <DialogDescription>请输入京东账号的 Cookie 信息</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>pt_pin *</Label>
                          <Input
                            value={cookieForm.ptPin}
                            onChange={(e) => setCookieForm({ ...cookieForm, ptPin: e.target.value })}
                            placeholder="账号标识"
                          />
                        </div>
                        <div>
                          <Label>pt_key *</Label>
                          <Textarea
                            value={cookieForm.ptKey}
                            onChange={(e) => setCookieForm({ ...cookieForm, ptKey: e.target.value })}
                            placeholder="Cookie 值"
                            rows={3}
                          />
                        </div>
                        <div>
                          <Label>昵称</Label>
                          <Input
                            value={cookieForm.nickname}
                            onChange={(e) => setCookieForm({ ...cookieForm, nickname: e.target.value })}
                            placeholder="用户昵称（可选）"
                          />
                        </div>
                        <div>
                          <Label>备注</Label>
                          <Input
                            value={cookieForm.remark}
                            onChange={(e) => setCookieForm({ ...cookieForm, remark: e.target.value })}
                            placeholder="备注信息（可选）"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowAddCookie(false)}>取消</Button>
                        <Button onClick={handleAddCookie} disabled={loading}>
                          {loading ? "添加中..." : "添加"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>账号</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>最后检测</TableHead>
                      <TableHead>最后更新</TableHead>
                      <TableHead>通知绑定</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cookies.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          暂无 Cookie 数据，请添加或从青龙面板同步
                        </TableCell>
                      </TableRow>
                    ) : (
                      cookies.map((cookie) => (
                        <TableRow key={cookie.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                <User className="w-4 h-4 text-primary" />
                              </div>
                              <div>
                                <div className="font-medium">{cookie.nickname || cookie.ptPin}</div>
                                <div className="text-xs text-muted-foreground">{cookie.ptPin}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={cookie.status} />
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{formatTime(cookie.lastCheckTime)}</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{formatTime(cookie.lastUpdateTime)}</div>
                          </TableCell>
                          <TableCell>
                            {cookie.notifications && cookie.notifications.length > 0 ? (
                              <div className="flex items-center gap-1">
                                <Bell className="w-4 h-4 text-green-500" />
                                <span className="text-sm">{cookie.notifications.length} 个</span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">未绑定</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleCheckCookie(cookie.id)}
                                disabled={refreshing}
                                title="检测状态"
                              >
                                <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedCookie(cookie);
                                  setShowUpdateCookie(true);
                                }}
                                title="更新 Cookie"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedCookie(cookie);
                                  setShowNotificationBinding(true);
                                }}
                                title="绑定通知"
                              >
                                <Bell className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setDeleteTarget({ type: "cookie", id: cookie.id })}
                                title="删除"
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 邮件配置标签页 */}
          <TabsContent value="email">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>邮件服务器配置</CardTitle>
                    <CardDescription>配置 SMTP 邮件服务器用于发送通知</CardDescription>
                  </div>
                  <Dialog open={showAddEmail} onOpenChange={setShowAddEmail}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="w-4 h-4 mr-2" />
                        添加邮件配置
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>添加邮件配置</DialogTitle>
                        <DialogDescription>配置 SMTP 邮件服务器</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>配置名称 *</Label>
                          <Input
                            value={emailForm.name}
                            onChange={(e) => setEmailForm({ ...emailForm, name: e.target.value })}
                            placeholder="例如：主邮箱"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>SMTP 服务器 *</Label>
                            <Input
                              value={emailForm.smtpHost}
                              onChange={(e) => setEmailForm({ ...emailForm, smtpHost: e.target.value })}
                              placeholder="smtp.example.com"
                            />
                          </div>
                          <div>
                            <Label>端口 *</Label>
                            <Input
                              type="number"
                              value={emailForm.smtpPort}
                              onChange={(e) => setEmailForm({ ...emailForm, smtpPort: parseInt(e.target.value) || 465 })}
                              placeholder="465"
                            />
                          </div>
                        </div>
                        <div>
                          <Label>SMTP 用户名 *</Label>
                          <Input
                            value={emailForm.smtpUser}
                            onChange={(e) => setEmailForm({ ...emailForm, smtpUser: e.target.value })}
                            placeholder="your@email.com"
                          />
                        </div>
                        <div>
                          <Label>SMTP 密码 *</Label>
                          <Input
                            type="password"
                            value={emailForm.smtpPass}
                            onChange={(e) => setEmailForm({ ...emailForm, smtpPass: e.target.value })}
                            placeholder="密码或授权码"
                          />
                        </div>
                        <div>
                          <Label>发件人邮箱 *</Label>
                          <Input
                            value={emailForm.fromEmail}
                            onChange={(e) => setEmailForm({ ...emailForm, fromEmail: e.target.value })}
                            placeholder="your@email.com"
                          />
                        </div>
                        <div>
                          <Label>发件人名称</Label>
                          <Input
                            value={emailForm.fromName}
                            onChange={(e) => setEmailForm({ ...emailForm, fromName: e.target.value })}
                            placeholder="京东Cookie管理系统"
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="useTLS"
                            checked={emailForm.useTLS}
                            onCheckedChange={(checked) => setEmailForm({ ...emailForm, useTLS: checked })}
                          />
                          <Label htmlFor="useTLS">使用 TLS 加密</Label>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowAddEmail(false)}>取消</Button>
                        <Button onClick={handleAddEmailConfig} disabled={loading}>
                          {loading ? "添加中..." : "添加"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>名称</TableHead>
                      <TableHead>SMTP 服务器</TableHead>
                      <TableHead>发件人</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {emailConfigs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          暂无邮件配置，请添加
                        </TableCell>
                      </TableRow>
                    ) : (
                      emailConfigs.map((config) => (
                        <TableRow key={config.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Mail className="w-4 h-4 text-primary" />
                              <span className="font-medium">{config.name}</span>
                              {config.isDefault && (
                                <Badge variant="secondary" className="text-xs">默认</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{config.smtpHost}:{config.smtpPort}</div>
                            <div className="text-xs text-muted-foreground">{config.smtpUser}</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{config.fromEmail}</div>
                            {config.fromName && (
                              <div className="text-xs text-muted-foreground">{config.fromName}</div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant={config.isActive ? "default" : "secondary"}>
                              {config.isActive ? "启用" : "禁用"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleTestEmail(config.id)}
                                disabled={loading}
                                title="发送测试邮件"
                              >
                                <Send className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setDeleteTarget({ type: "email", id: config.id })}
                                title="删除"
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 青龙面板标签页 */}
          <TabsContent value="qinglong">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>青龙面板配置</CardTitle>
                    <CardDescription>配置青龙面板连接信息</CardDescription>
                  </div>
                  <Dialog open={showAddQL} onOpenChange={setShowAddQL}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="w-4 h-4 mr-2" />
                        添加青龙配置
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>添加青龙面板配置</DialogTitle>
                        <DialogDescription>请输入青龙面板的连接信息</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>配置名称</Label>
                          <Input
                            value={qlForm.name}
                            onChange={(e) => setQlForm({ ...qlForm, name: e.target.value })}
                            placeholder="例如：主青龙"
                          />
                        </div>
                        <div>
                          <Label>面板地址 *</Label>
                          <Input
                            value={qlForm.host}
                            onChange={(e) => setQlForm({ ...qlForm, host: e.target.value })}
                            placeholder="http://192.168.1.1:5700"
                          />
                        </div>
                        <div>
                          <Label>Client ID *</Label>
                          <Input
                            value={qlForm.clientId}
                            onChange={(e) => setQlForm({ ...qlForm, clientId: e.target.value })}
                            placeholder="青龙开放应用 Client ID"
                          />
                        </div>
                        <div>
                          <Label>Client Secret *</Label>
                          <Input
                            type="password"
                            value={qlForm.clientSecret}
                            onChange={(e) => setQlForm({ ...qlForm, clientSecret: e.target.value })}
                            placeholder="青龙开放应用 Client Secret"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowAddQL(false)}>取消</Button>
                        <Button onClick={handleAddQLConfig} disabled={loading}>
                          {loading ? "添加中..." : "添加"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>名称</TableHead>
                      <TableHead>面板地址</TableHead>
                      <TableHead>Client ID</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {qlConfigs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          暂无青龙面板配置，请添加
                        </TableCell>
                      </TableRow>
                    ) : (
                      qlConfigs.map((config) => (
                        <TableRow key={config.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Server className="w-4 h-4 text-primary" />
                              <span className="font-medium">{config.name || "未命名"}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{config.host}</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm font-mono">{config.clientId.substring(0, 12)}...</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={config.isActive ? "default" : "secondary"}>
                              {config.isActive ? "启用" : "禁用"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget({ type: "qinglong", id: config.id })}
                              title="删除"
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 操作日志标签页 */}
          <TabsContent value="logs">
            <div className="grid gap-6">
              {/* Cookie 更新日志 */}
              <Card>
                <CardHeader>
                  <CardTitle>Cookie 更新日志</CardTitle>
                  <CardDescription>记录所有 Cookie 更新操作</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>时间</TableHead>
                          <TableHead>账号</TableHead>
                          <TableHead>状态变更</TableHead>
                          <TableHead>结果</TableHead>
                          <TableHead>IP</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {updateLogs.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center text-muted-foreground py-4">
                              暂无更新日志
                            </TableCell>
                          </TableRow>
                        ) : (
                          updateLogs.map((log) => (
                            <TableRow key={log.id}>
                              <TableCell className="text-sm">{formatTime(log.updatedAt)}</TableCell>
                              <TableCell className="text-sm">{log.cookieId.substring(0, 8)}...</TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  {log.oldStatus && <StatusBadge status={log.oldStatus} />}
                                  <span>→</span>
                                  {log.newStatus && <StatusBadge status={log.newStatus} />}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant={log.success ? "default" : "destructive"}>
                                  {log.success ? "成功" : "失败"}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground">{log.clientIp || "-"}</TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* 检测日志 */}
              <Card>
                <CardHeader>
                  <CardTitle>检测日志</CardTitle>
                  <CardDescription>记录所有 Cookie 检测结果</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>时间</TableHead>
                          <TableHead>账号</TableHead>
                          <TableHead>检测结果</TableHead>
                          <TableHead>详情</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {checkLogs.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center text-muted-foreground py-4">
                              暂无检测日志
                            </TableCell>
                          </TableRow>
                        ) : (
                          checkLogs.map((log) => (
                            <TableRow key={log.id}>
                              <TableCell className="text-sm">{formatTime(log.checkedAt)}</TableCell>
                              <TableCell className="text-sm">{log.cookieId.substring(0, 8)}...</TableCell>
                              <TableCell>
                                <StatusBadge status={log.status} />
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground">{log.message || "-"}</TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* 通知日志 */}
              <Card>
                <CardHeader>
                  <CardTitle>通知日志</CardTitle>
                  <CardDescription>记录所有发送的通知</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>时间</TableHead>
                          <TableHead>类型</TableHead>
                          <TableHead>收件人</TableHead>
                          <TableHead>主题</TableHead>
                          <TableHead>状态</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {notificationLogs.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center text-muted-foreground py-4">
                              暂无通知日志
                            </TableCell>
                          </TableRow>
                        ) : (
                          notificationLogs.map((log) => (
                            <TableRow key={log.id}>
                              <TableCell className="text-sm">{formatTime(log.createdAt)}</TableCell>
                              <TableCell className="text-sm">{log.type}</TableCell>
                              <TableCell className="text-sm">{log.recipient}</TableCell>
                              <TableCell className="text-sm">{log.subject || "-"}</TableCell>
                              <TableCell>
                                <Badge variant={log.status === "sent" ? "default" : log.status === "failed" ? "destructive" : "secondary"}>
                                  {log.status === "sent" ? "已发送" : log.status === "failed" ? "失败" : "待发送"}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t bg-card mt-auto">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>京东 Cookie 管理系统</span>
            <span>共 {cookies.length} 个账号 | 有效 {cookies.filter(c => c.status === "valid").length} 个</span>
          </div>
        </div>
      </footer>

      {/* 更新 Cookie 对话框 */}
      <Dialog open={showUpdateCookie} onOpenChange={setShowUpdateCookie}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>更新 Cookie</DialogTitle>
            <DialogDescription>
              为账号 <strong>{selectedCookie?.nickname || selectedCookie?.ptPin}</strong> 更新 Cookie
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>新的 pt_key</Label>
              <Textarea
                value={updateCookieForm.ptKey}
                onChange={(e) => setUpdateCookieForm({ ptKey: e.target.value })}
                placeholder="请输入新的 Cookie 值"
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUpdateCookie(false)}>取消</Button>
            <Button onClick={handleUpdateCookie} disabled={loading}>
              {loading ? "更新中..." : "更新"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 添加通知绑定对话框 */}
      <Dialog open={showNotificationBinding} onOpenChange={setShowNotificationBinding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>绑定通知邮箱</DialogTitle>
            <DialogDescription>
              为账号 <strong>{selectedCookie?.nickname || selectedCookie?.ptPin}</strong> 绑定通知邮箱
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>邮箱地址 *</Label>
              <Input
                type="email"
                value={notificationForm.email}
                onChange={(e) => setNotificationForm({ ...notificationForm, email: e.target.value })}
                placeholder="your@email.com"
              />
            </div>
            <div className="space-y-2">
              <Label>通知场景</Label>
              <div className="flex items-center space-x-2">
                <Switch
                  id="notifyInvalid"
                  checked={notificationForm.notifyOnInvalid}
                  onCheckedChange={(checked) => setNotificationForm({ ...notificationForm, notifyOnInvalid: checked })}
                />
                <Label htmlFor="notifyInvalid">Cookie 失效时通知</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="notifyExpiring"
                  checked={notificationForm.notifyOnExpiring}
                  onCheckedChange={(checked) => setNotificationForm({ ...notificationForm, notifyOnExpiring: checked })}
                />
                <Label htmlFor="notifyExpiring">Cookie 即将过期时通知</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="notifyUpdate"
                  checked={notificationForm.notifyOnUpdate}
                  onCheckedChange={(checked) => setNotificationForm({ ...notificationForm, notifyOnUpdate: checked })}
                />
                <Label htmlFor="notifyUpdate">Cookie 更新成功时通知</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNotificationBinding(false)}>取消</Button>
            <Button onClick={handleAddNotification} disabled={loading}>
              {loading ? "绑定中..." : "绑定"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              此操作无法撤销，确定要删除此{deleteTarget?.type === "cookie" ? "Cookie" : deleteTarget?.type === "email" ? "邮件配置" : "青龙配置"}吗？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction 
              onClick={deleteTarget?.type === "email" ? handleDeleteEmailConfig : handleDeleteCookie}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
