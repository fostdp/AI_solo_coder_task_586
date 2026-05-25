"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
exports.runAsync = runAsync;
exports.allAsync = allAsync;
exports.getAsync = getAsync;
const sqlite3_1 = __importDefault(require("sqlite3"));
const path_1 = __importDefault(require("path"));
const dbPath = path_1.default.join(process.cwd(), 'contracts.db');
console.log('数据库路径:', dbPath);
sqlite3_1.default.verbose();
const db = new sqlite3_1.default.Database(dbPath, (err) => {
    if (err) {
        console.error('数据库连接失败:', err.message);
    }
    else {
        console.log('数据库连接成功');
    }
});
exports.db = db;
function runAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err)
                reject(err);
            else
                resolve({ lastID: this.lastID, changes: this.changes });
        });
    });
}
function allAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err)
                reject(err);
            else
                resolve(rows);
        });
    });
}
function getAsync(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err)
                reject(err);
            else
                resolve(row);
        });
    });
}
async function initDb() {
    console.log('正在初始化数据库...');
    await runAsync(`
    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      icon TEXT,
      category TEXT,
      fields TEXT NOT NULL,
      contentTemplate TEXT NOT NULL,
      isShared INTEGER DEFAULT 0,
      shareCode TEXT,
      shareExpiresAt TEXT,
      createdBy TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
    await runAsync(`
    CREATE TABLE IF NOT EXISTS contract_records (
      id TEXT PRIMARY KEY,
      templateId TEXT NOT NULL,
      templateName TEXT NOT NULL,
      fieldValues TEXT NOT NULL,
      generatedContent TEXT NOT NULL,
      signatureA TEXT,
      signatureB TEXT,
      signatureDate TEXT,
      expiryDate TEXT,
      reminderSent INTEGER DEFAULT 0,
      isRenewed INTEGER DEFAULT 0,
      parentRecordId TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (templateId) REFERENCES templates(id)
    )
  `);
    await runAsync(`
    CREATE TABLE IF NOT EXISTS template_shares (
      id TEXT PRIMARY KEY,
      templateId TEXT NOT NULL,
      shareCode TEXT UNIQUE NOT NULL,
      shareUrl TEXT,
      createdBy TEXT,
      collaborators TEXT,
      permissions TEXT DEFAULT 'view',
      expiresAt TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (templateId) REFERENCES templates(id)
    )
  `);
    await runAsync(`
    CREATE TABLE IF NOT EXISTS contract_reminders (
      id TEXT PRIMARY KEY,
      recordId TEXT NOT NULL,
      reminderDate TEXT NOT NULL,
      reminderType TEXT DEFAULT 'expiry',
      message TEXT,
      isSent INTEGER DEFAULT 0,
      sentAt TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (recordId) REFERENCES contract_records(id)
    )
  `);
    await runAsync(`
    CREATE TABLE IF NOT EXISTS collaboration_sessions (
      id TEXT PRIMARY KEY,
      templateId TEXT NOT NULL,
      userId TEXT,
      userName TEXT,
      isActive INTEGER DEFAULT 1,
      lastActivity TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (templateId) REFERENCES templates(id)
    )
  `);
    const countResult = await getAsync('SELECT COUNT(*) as count FROM templates');
    if (countResult.count === 0) {
        console.log('正在插入初始模板数据...');
        const rentalFields = JSON.stringify([
            { id: 'partyA_name', name: 'partyA_name', label: '甲方（出租方）姓名', type: 'text', step: 1, required: true },
            { id: 'partyA_idcard', name: 'partyA_idcard', label: '甲方身份证号', type: 'text', step: 1, required: true },
            { id: 'partyA_phone', name: 'partyA_phone', label: '甲方联系电话', type: 'text', step: 1, required: true },
            { id: 'partyB_name', name: 'partyB_name', label: '乙方（承租方）姓名', type: 'text', step: 2, required: true },
            { id: 'partyB_idcard', name: 'partyB_idcard', label: '乙方身份证号', type: 'text', step: 2, required: true },
            { id: 'partyB_phone', name: 'partyB_phone', label: '乙方联系电话', type: 'text', step: 2, required: true },
            { id: 'house_address', name: 'house_address', label: '房屋地址', type: 'textarea', step: 3, required: true },
            { id: 'house_area', name: 'house_area', label: '房屋面积（平方米）', type: 'number', step: 3, required: true },
            { id: 'rental_start', name: 'rental_start', label: '租赁开始日期', type: 'date', step: 3, required: true },
            { id: 'rental_end', name: 'rental_end', label: '租赁结束日期', type: 'date', step: 3, required: true },
            { id: 'monthly_rent', name: 'monthly_rent', label: '月租金（元）', type: 'number', step: 4, required: true },
            { id: 'payment_method', name: 'payment_method', label: '付款方式', type: 'select', step: 4, required: true, options: ['押一付一', '押一付三', '押一付六', '年付'] },
            { id: 'deposit', name: 'deposit', label: '押金金额（元）', type: 'number', step: 4, required: true },
            { id: 'additional_terms', name: 'additional_terms', label: '其他约定条款', type: 'textarea', step: 5, required: false },
        ]);
        const rentalContent = `# 房屋租赁合同

**合同编号：** {{contractNo}}
**签订日期：** {{signDate}}

## 第一条 合同当事人

**甲方（出租方）：** {{partyA_name}}
**身份证号：** {{partyA_idcard}}
**联系电话：** {{partyA_phone}}

**乙方（承租方）：** {{partyB_name}}
**身份证号：** {{partyB_idcard}}
**联系电话：** {{partyB_phone}}

## 第二条 房屋基本情况

甲方将坐落于**{{house_address}}**的房屋出租给乙方使用。
该房屋建筑面积共**{{house_area}}**平方米。

## 第三条 租赁期限

租赁期限自**{{rental_start}}**至**{{rental_end}}**止。
租赁期满，甲方有权收回出租房屋，乙方应如期交还。

## 第四条 租金及支付方式

1. 该房屋月租金为人民币**{{monthly_rent}}**元（大写：{{monthly_rent_cn}}）。
2. 付款方式：**{{payment_method}}**。
3. 押金：人民币**{{deposit}}**元，租赁期满或合同解除后，抵扣应由乙方承担的费用后，剩余部分应如数返还乙方。

## 第五条 其他约定

{{additional_terms}}

## 第六条 签字确认

甲方签字：_________________　　　　乙方签字：_________________

日期：_________________　　　　　　日期：_________________`;
        await runAsync('INSERT INTO templates (id, name, description, icon, category, fields, contentTemplate) VALUES (?, ?, ?, ?, ?, ?, ?)', ['rental', '房屋租赁合同', '适用于住宅、商铺等房屋租赁场景', '🏠', '房产', rentalFields, rentalContent]);
        const serviceFields = JSON.stringify([
            { id: 'employer_name', name: 'employer_name', label: '甲方（聘用方）名称', type: 'text', step: 1, required: true },
            { id: 'employer_representative', name: 'employer_representative', label: '甲方法定代表人', type: 'text', step: 1, required: true },
            { id: 'employer_address', name: 'employer_address', label: '甲方地址', type: 'textarea', step: 1, required: true },
            { id: 'employee_name', name: 'employee_name', label: '乙方（受聘方）姓名', type: 'text', step: 2, required: true },
            { id: 'employee_idcard', name: 'employee_idcard', label: '乙方身份证号', type: 'text', step: 2, required: true },
            { id: 'employee_phone', name: 'employee_phone', label: '乙方联系电话', type: 'text', step: 2, required: true },
            { id: 'service_content', name: 'service_content', label: '劳务内容', type: 'textarea', step: 3, required: true },
            { id: 'service_location', name: 'service_location', label: '劳务地点', type: 'text', step: 3, required: true },
            { id: 'contract_start', name: 'contract_start', label: '合同开始日期', type: 'date', step: 3, required: true },
            { id: 'contract_end', name: 'contract_end', label: '合同结束日期', type: 'date', step: 3, required: true },
            { id: 'service_fee', name: 'service_fee', label: '劳务报酬总额（元）', type: 'number', step: 4, required: true },
            { id: 'payment_cycle', name: 'payment_cycle', label: '支付周期', type: 'select', step: 4, required: true, options: ['一次性支付', '按月支付', '按周支付', '按完成进度支付'] },
            { id: 'work_hours', name: 'work_hours', label: '每日工作时长（小时）', type: 'number', step: 4, required: false },
            { id: 'responsibilities', name: 'responsibilities', label: '双方责任约定', type: 'textarea', step: 5, required: false },
        ]);
        const serviceContent = `# 劳务合同

**合同编号：** {{contractNo}}
**签订日期：** {{signDate}}

## 第一条 合同双方

**甲方（聘用方）：** {{employer_name}}
**法定代表人：** {{employer_representative}}
**地址：** {{employer_address}}

**乙方（受聘方）：** {{employee_name}}
**身份证号：** {{employee_idcard}}
**联系电话：** {{employee_phone}}

## 第二条 劳务内容及地点

1. 乙方同意为甲方提供以下劳务服务：
   {{service_content}}

2. 劳务地点：**{{service_location}}**

## 第三条 合同期限

本合同自**{{contract_start}}**起至**{{contract_end}}**止。

## 第四条 劳务报酬

1. 劳务报酬总额为人民币**{{service_fee}}**元（大写：{{service_fee_cn}}）。
2. 支付方式：**{{payment_cycle}}**。
3. {{#work_hours}}每日工作时长：**{{work_hours}}**小时。{{/work_hours}}

## 第五条 双方责任

{{responsibilities}}

## 第六条 违约责任

任何一方违反本合同约定，应承担相应的违约责任。

## 第七条 签字确认

甲方（盖章）：_________________　　　　乙方签字：_________________

法定代表人签字：___________　　　　　　日期：_________________

日期：_________________`;
        await runAsync('INSERT INTO templates (id, name, description, icon, category, fields, contentTemplate) VALUES (?, ?, ?, ?, ?, ?, ?)', ['service', '劳务合同', '适用于短期劳务、兼职、服务外包等场景', '👔', '劳务', serviceFields, serviceContent]);
        const loanFields = JSON.stringify([
            { id: 'lender_name', name: 'lender_name', label: '甲方（出借人）姓名', type: 'text', step: 1, required: true },
            { id: 'lender_idcard', name: 'lender_idcard', label: '甲方身份证号', type: 'text', step: 1, required: true },
            { id: 'lender_phone', name: 'lender_phone', label: '甲方联系电话', type: 'text', step: 1, required: true },
            { id: 'borrower_name', name: 'borrower_name', label: '乙方（借款人）姓名', type: 'text', step: 2, required: true },
            { id: 'borrower_idcard', name: 'borrower_idcard', label: '乙方身份证号', type: 'text', step: 2, required: true },
            { id: 'borrower_phone', name: 'borrower_phone', label: '乙方联系电话', type: 'text', step: 2, required: true },
            { id: 'loan_amount', name: 'loan_amount', label: '借款金额（元）', type: 'number', step: 3, required: true },
            { id: 'loan_purpose', name: 'loan_purpose', label: '借款用途', type: 'text', step: 3, required: true },
            { id: 'loan_date', name: 'loan_date', label: '借款日期', type: 'date', step: 3, required: true },
            { id: 'repayment_date', name: 'repayment_date', label: '还款日期', type: 'date', step: 3, required: true },
            { id: 'interest_rate', name: 'interest_rate', label: '年利率（%）', type: 'number', step: 4, required: false },
            { id: 'repayment_method', name: 'repayment_method', label: '还款方式', type: 'select', step: 4, required: true, options: ['到期一次性还本付息', '分期还款', '先息后本'] },
            { id: 'guarantor_name', name: 'guarantor_name', label: '担保人姓名（如有）', type: 'text', step: 5, required: false },
            { id: 'additional_clauses', name: 'additional_clauses', label: '附加条款', type: 'textarea', step: 5, required: false },
        ]);
        const loanContent = `# 借款合同

**合同编号：** {{contractNo}}
**签订日期：** {{signDate}}

## 第一条 合同当事人

**甲方（出借人）：** {{lender_name}}
**身份证号：** {{lender_idcard}}
**联系电话：** {{lender_phone}}

**乙方（借款人）：** {{borrower_name}}
**身份证号：** {{borrower_idcard}}
**联系电话：** {{borrower_phone}}

## 第二条 借款详情

1. 借款金额：人民币**{{loan_amount}}**元（大写：{{loan_amount_cn}}）。
2. 借款用途：**{{loan_purpose}}**。
3. 借款日期：**{{loan_date}}**。
4. 还款日期：**{{repayment_date}}**。

## 第三条 利息及还款方式

1. {{#interest_rate}}年利率：**{{interest_rate}}**%。{{/interest_rate}}
2. 还款方式：**{{repayment_method}}**。

## 第四条 担保条款

{{#guarantor_name}}担保人：**{{guarantor_name}}**，同意为乙方借款承担连带保证责任。{{/guarantor_name}}

## 第五条 附加条款

{{additional_clauses}}

## 第六条 违约责任

乙方如逾期还款，应承担相应违约责任。

## 第七条 签字确认

甲方签字：_________________　　　　乙方签字：_________________

日期：_________________　　　　　　日期：_________________

{{#guarantor_name}}担保人签字：_________________　　　日期：_________________{{/guarantor_name}}`;
        await runAsync('INSERT INTO templates (id, name, description, icon, category, fields, contentTemplate) VALUES (?, ?, ?, ?, ?, ?, ?)', ['loan', '借款合同', '适用于个人之间、企业之间的资金借贷场景', '💰', '金融', loanFields, loanContent]);
        console.log('初始模板数据插入完成');
    }
}
initDb().catch(err => console.error('数据库初始化失败:', err));
