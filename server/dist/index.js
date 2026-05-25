"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const crypto_1 = __importDefault(require("crypto"));
console.log('正在导入数据库模块...');
require("./db");
const db_1 = require("./db");
console.log('数据库模块导入成功');
const app = (0, express_1.default)();
const PORT = 3001;
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.get('/api/health', (req, res) => {
    res.json({ success: true, message: '服务运行正常' });
});
function generateId() {
    return crypto_1.default.randomBytes(16).toString('hex');
}
app.get('/api/templates', async (req, res) => {
    try {
        const templates = await (0, db_1.allAsync)('SELECT * FROM templates ORDER BY createdAt DESC');
        const parsedTemplates = templates.map((t) => ({
            ...t,
            fields: JSON.parse(t.fields),
        }));
        res.json({ success: true, data: parsedTemplates });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '获取模板列表失败' });
    }
});
app.get('/api/templates/:id', async (req, res) => {
    try {
        const template = await (0, db_1.getAsync)('SELECT * FROM templates WHERE id = ?', [req.params.id]);
        if (!template) {
            return res.status(404).json({ success: false, error: '模板不存在' });
        }
        const parsedTemplate = {
            ...template,
            fields: JSON.parse(template.fields),
        };
        res.json({ success: true, data: parsedTemplate });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '获取模板失败' });
    }
});
app.get('/api/records', async (req, res) => {
    try {
        const records = await (0, db_1.allAsync)('SELECT * FROM contract_records ORDER BY createdAt DESC');
        const parsedRecords = records.map((r) => ({
            ...r,
            fieldValues: JSON.parse(r.fieldValues),
        }));
        res.json({ success: true, data: parsedRecords });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '获取记录列表失败' });
    }
});
app.get('/api/records/:id', async (req, res) => {
    try {
        const record = await (0, db_1.getAsync)('SELECT * FROM contract_records WHERE id = ?', [req.params.id]);
        if (!record) {
            return res.status(404).json({ success: false, error: '记录不存在' });
        }
        const parsedRecord = {
            ...record,
            fieldValues: JSON.parse(record.fieldValues),
        };
        res.json({ success: true, data: parsedRecord });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '获取记录失败' });
    }
});
app.post('/api/records', async (req, res) => {
    try {
        const { templateId, templateName, fieldValues, generatedContent } = req.body;
        const id = generateId();
        const now = new Date().toISOString();
        await (0, db_1.runAsync)('INSERT INTO contract_records (id, templateId, templateName, fieldValues, generatedContent, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, templateId, templateName, JSON.stringify(fieldValues), generatedContent, now, now]);
        const record = await (0, db_1.getAsync)('SELECT * FROM contract_records WHERE id = ?', [id]);
        const parsedRecord = {
            ...record,
            fieldValues: JSON.parse(record.fieldValues),
        };
        res.json({ success: true, data: parsedRecord });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '创建记录失败' });
    }
});
app.put('/api/records/:id', async (req, res) => {
    try {
        const { fieldValues, generatedContent } = req.body;
        const now = new Date().toISOString();
        await (0, db_1.runAsync)('UPDATE contract_records SET fieldValues = ?, generatedContent = ?, updatedAt = ? WHERE id = ?', [JSON.stringify(fieldValues), generatedContent, now, req.params.id]);
        const record = await (0, db_1.getAsync)('SELECT * FROM contract_records WHERE id = ?', [req.params.id]);
        if (!record) {
            return res.status(404).json({ success: false, error: '记录不存在' });
        }
        const parsedRecord = {
            ...record,
            fieldValues: JSON.parse(record.fieldValues),
        };
        res.json({ success: true, data: parsedRecord });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '更新记录失败' });
    }
});
app.delete('/api/records/:id', async (req, res) => {
    try {
        const record = await (0, db_1.getAsync)('SELECT * FROM contract_records WHERE id = ?', [req.params.id]);
        if (!record) {
            return res.status(404).json({ success: false, error: '记录不存在' });
        }
        await (0, db_1.runAsync)('DELETE FROM contract_records WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '删除记录失败' });
    }
});
app.post('/api/records/:id/signature', async (req, res) => {
    try {
        const { party, signatureData } = req.body;
        const { id } = req.params;
        const now = new Date().toISOString();
        const record = await (0, db_1.getAsync)('SELECT * FROM contract_records WHERE id = ?', [id]);
        if (!record) {
            return res.status(404).json({ success: false, error: '记录不存在' });
        }
        const updateField = party === 'A' ? 'signatureA' : 'signatureB';
        await (0, db_1.runAsync)(`UPDATE contract_records SET ${updateField} = ?, signatureDate = ?, updatedAt = ? WHERE id = ?`, [signatureData, now, now, id]);
        const updatedRecord = await (0, db_1.getAsync)('SELECT * FROM contract_records WHERE id = ?', [id]);
        const parsedRecord = {
            ...updatedRecord,
            fieldValues: JSON.parse(updatedRecord.fieldValues),
        };
        res.json({ success: true, data: parsedRecord });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '保存签名失败' });
    }
});
app.get('/api/templates/:id/share', async (req, res) => {
    try {
        const shares = await (0, db_1.allAsync)('SELECT * FROM template_shares WHERE templateId = ? ORDER BY createdAt DESC', [req.params.id]);
        const parsedShares = shares.map((s) => ({
            ...s,
            collaborators: s.collaborators ? JSON.parse(s.collaborators) : [],
        }));
        res.json({ success: true, data: parsedShares });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '获取分享列表失败' });
    }
});
app.post('/api/templates/:id/share', async (req, res) => {
    try {
        const { permissions, expiresAt, collaborators } = req.body;
        const templateId = req.params.id;
        const id = generateId();
        const shareCode = Math.random().toString(36).substring(2, 10).toUpperCase();
        const shareUrl = `${req.protocol}://${req.get('host')}/share/${shareCode}`;
        const now = new Date().toISOString();
        await (0, db_1.runAsync)('INSERT INTO template_shares (id, templateId, shareCode, shareUrl, collaborators, permissions, expiresAt, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id, templateId, shareCode, shareUrl, JSON.stringify(collaborators || []), permissions || 'view', expiresAt, now]);
        await (0, db_1.runAsync)('UPDATE templates SET isShared = 1, shareCode = ?, shareExpiresAt = ? WHERE id = ?', [shareCode, expiresAt, templateId]);
        const share = await (0, db_1.getAsync)('SELECT * FROM template_shares WHERE id = ?', [id]);
        const parsedShare = {
            ...share,
            collaborators: share.collaborators ? JSON.parse(share.collaborators) : [],
        };
        res.json({ success: true, data: parsedShare });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '创建分享失败' });
    }
});
app.get('/api/share/:code', async (req, res) => {
    try {
        const share = await (0, db_1.getAsync)('SELECT * FROM template_shares WHERE shareCode = ?', [req.params.code]);
        if (!share) {
            return res.status(404).json({ success: false, error: '分享链接无效或已过期' });
        }
        if (share.expiresAt && new Date(share.expiresAt) < new Date()) {
            return res.status(403).json({ success: false, error: '分享链接已过期' });
        }
        const template = await (0, db_1.getAsync)('SELECT * FROM templates WHERE id = ?', [share.templateId]);
        if (!template) {
            return res.status(404).json({ success: false, error: '模板不存在' });
        }
        const parsedTemplate = {
            ...template,
            fields: JSON.parse(template.fields),
        };
        const parsedShare = {
            ...share,
            collaborators: share.collaborators ? JSON.parse(share.collaborators) : [],
        };
        res.json({ success: true, data: { share: parsedShare, template: parsedTemplate } });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '获取分享模板失败' });
    }
});
app.post('/api/collaboration/:templateId/join', async (req, res) => {
    try {
        const { userName } = req.body;
        const templateId = req.params.templateId;
        const id = generateId();
        const now = new Date().toISOString();
        await (0, db_1.runAsync)('INSERT INTO collaboration_sessions (id, templateId, userId, userName, lastActivity, createdAt) VALUES (?, ?, ?, ?, ?, ?)', [id, templateId, id, userName, now, now]);
        const sessions = await (0, db_1.allAsync)('SELECT * FROM collaboration_sessions WHERE templateId = ? AND isActive = 1', [templateId]);
        res.json({ success: true, data: { sessionId: id, collaborators: sessions } });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '加入协作失败' });
    }
});
app.post('/api/collaboration/:templateId/save', async (req, res) => {
    try {
        const { name, description, fields, contentTemplate } = req.body;
        const templateId = req.params.templateId;
        const now = new Date().toISOString();
        await (0, db_1.runAsync)('UPDATE templates SET name = ?, description = ?, fields = ?, contentTemplate = ? WHERE id = ?', [name, description, JSON.stringify(fields), contentTemplate, templateId]);
        await (0, db_1.runAsync)('UPDATE collaboration_sessions SET lastActivity = ? WHERE templateId = ? AND isActive = 1', [now, templateId]);
        const template = await (0, db_1.getAsync)('SELECT * FROM templates WHERE id = ?', [templateId]);
        const parsedTemplate = {
            ...template,
            fields: JSON.parse(template.fields),
        };
        res.json({ success: true, data: parsedTemplate });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '保存协作内容失败' });
    }
});
app.post('/api/collaboration/:templateId/leave', async (req, res) => {
    try {
        const { sessionId } = req.body;
        await (0, db_1.runAsync)('UPDATE collaboration_sessions SET isActive = 0 WHERE id = ?', [sessionId]);
        res.json({ success: true });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '离开协作失败' });
    }
});
app.get('/api/reminders/upcoming', async (req, res) => {
    try {
        const { days = 30 } = req.query;
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + parseInt(days));
        const targetDateStr = targetDate.toISOString().split('T')[0];
        const records = await (0, db_1.allAsync)(`
      SELECT cr.*, 
             julianday(cr.expiryDate) - julianday('now') as daysRemaining
      FROM contract_records cr
      WHERE cr.expiryDate IS NOT NULL 
        AND cr.expiryDate <= ? 
        AND cr.isRenewed = 0
        AND cr.reminderSent = 0
      ORDER BY cr.expiryDate ASC
    `, [targetDateStr]);
        const parsedRecords = records.map((r) => ({
            ...r,
            fieldValues: JSON.parse(r.fieldValues),
        }));
        res.json({ success: true, data: parsedRecords });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '获取即将到期合同失败' });
    }
});
app.post('/api/records/:id/renew', async (req, res) => {
    try {
        const { newExpiryDate, fieldValues } = req.body;
        const parentId = req.params.id;
        const now = new Date().toISOString();
        const parentRecord = await (0, db_1.getAsync)('SELECT * FROM contract_records WHERE id = ?', [parentId]);
        if (!parentRecord) {
            return res.status(404).json({ success: false, error: '原合同不存在' });
        }
        const newId = generateId();
        const parentFieldValues = JSON.parse(parentRecord.fieldValues);
        const mergedFieldValues = { ...parentFieldValues, ...fieldValues };
        let content = parentRecord.generatedContent;
        if (mergedFieldValues.rental_start && mergedFieldValues.rental_end) {
            content = content.replace(parentFieldValues.rental_start || '', mergedFieldValues.rental_start);
            content = content.replace(parentFieldValues.rental_end || '', mergedFieldValues.rental_end);
        }
        if (mergedFieldValues.contract_start && mergedFieldValues.contract_end) {
            content = content.replace(parentFieldValues.contract_start || '', mergedFieldValues.contract_start);
            content = content.replace(parentFieldValues.contract_end || '', mergedFieldValues.contract_end);
        }
        await (0, db_1.runAsync)('INSERT INTO contract_records (id, templateId, templateName, fieldValues, generatedContent, expiryDate, parentRecordId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [newId, parentRecord.templateId, parentRecord.templateName + ' (续约)', JSON.stringify(mergedFieldValues), content, newExpiryDate, parentId, now, now]);
        await (0, db_1.runAsync)('UPDATE contract_records SET isRenewed = 1 WHERE id = ?', [parentId]);
        const newRecord = await (0, db_1.getAsync)('SELECT * FROM contract_records WHERE id = ?', [newId]);
        const parsedRecord = {
            ...newRecord,
            fieldValues: JSON.parse(newRecord.fieldValues),
        };
        res.json({ success: true, data: parsedRecord });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '生成续约合同失败' });
    }
});
app.post('/api/records/:id/reminder', async (req, res) => {
    try {
        const { reminderDate, message } = req.body;
        const recordId = req.params.id;
        const id = generateId();
        const now = new Date().toISOString();
        await (0, db_1.runAsync)('INSERT INTO contract_reminders (id, recordId, reminderDate, message, createdAt) VALUES (?, ?, ?, ?, ?)', [id, recordId, reminderDate, message, now]);
        const reminder = await (0, db_1.getAsync)('SELECT * FROM contract_reminders WHERE id = ?', [id]);
        res.json({ success: true, data: reminder });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '创建提醒失败' });
    }
});
app.post('/api/templates', async (req, res) => {
    try {
        const { name, description, icon, category, fields, contentTemplate } = req.body;
        const id = generateId();
        const now = new Date().toISOString();
        await (0, db_1.runAsync)('INSERT INTO templates (id, name, description, icon, category, fields, contentTemplate, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id, name, description || '', icon || '📄', category || '其他', JSON.stringify(fields), contentTemplate, now]);
        const template = await (0, db_1.getAsync)('SELECT * FROM templates WHERE id = ?', [id]);
        const parsedTemplate = {
            ...template,
            fields: JSON.parse(template.fields),
        };
        res.json({ success: true, data: parsedTemplate });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '创建模板失败' });
    }
});
app.put('/api/templates/:id', async (req, res) => {
    try {
        const { name, description, icon, category, fields, contentTemplate } = req.body;
        const id = req.params.id;
        await (0, db_1.runAsync)('UPDATE templates SET name = ?, description = ?, icon = ?, category = ?, fields = ?, contentTemplate = ? WHERE id = ?', [name, description, icon, category, JSON.stringify(fields), contentTemplate, id]);
        const template = await (0, db_1.getAsync)('SELECT * FROM templates WHERE id = ?', [id]);
        const parsedTemplate = {
            ...template,
            fields: JSON.parse(template.fields),
        };
        res.json({ success: true, data: parsedTemplate });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '更新模板失败' });
    }
});
app.delete('/api/templates/:id', async (req, res) => {
    try {
        await (0, db_1.runAsync)('DELETE FROM templates WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    }
    catch (error) {
        res.status(500).json({ success: false, error: '删除模板失败' });
    }
});
app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
});
