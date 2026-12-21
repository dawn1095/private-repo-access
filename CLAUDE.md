# 插件/模块格式说明
.plugin：适用于iOS应用Loon

.sgmodule：适用于iOS应用Surge

.yaml：适用于iOS应用Egern

.stoverride：适用于iOS应用Stash

Stash 约束：Token 不得写入可订阅的公开文件；
本仓库 Stash 为单文件覆写 github-private.stoverride（mitm + http.script 触发项
+ script-providers + 覆写参数 arguments，参数默认空零 Token）；Token 由用户在
覆写详情「参数」中填写（Stash 5.0+，值只存本机），旧版本也可在本机另建本地覆写
为同名触发项传入 argument（$argument 为空时脚本回退读 $persistentStore）。

特别注意：不要用错了文件格式。