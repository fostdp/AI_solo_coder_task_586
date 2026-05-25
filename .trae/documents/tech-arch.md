## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        A["React 单页应用"]
        B["路由管理 (React Router)"]
        C["状态管理 (Context API)"]
        D["UI组件库"]
        E["PDF导出 (html2canvas + jsPDF)"]
    end
    
    subgraph "后端层"
        F["Express API 服务"]
        G["模板管理 API"]
        H["记录管理 API"]
    end
    
    subgraph "数据层"
        I["SQLite 数据库"]
        J["合同模板表"]
        K["用户记录表"]
    end
    
    A --> B
    A --> C
    A --> D
    A --> E
    A --> F
    F --> G
    F --> H
    G --> I
    H --> I
    I --> J
    I --> K
```

## 2. 技术栈说明

- **前端**：React@18 + TypeScript + Vite@5 + TailwindCSS@3
- **路由**：React Router Dom@6
- **状态管理**：React Context API + useReducer
- **PDF导出**：html2canvas + jsPDF
- **后端**：Express@4 + TypeScript
- **数据库**：SQLite3 + better-sqlite3
- **CORS**：cors 中间件
- **初始化工具**：Vite 官方脚手架

## 3. 路由定义

### 前端路由
| 路由路径 | 页面名称 | 功能说明 |
|----------|----------|----------|
| / | 模板选择页 | 展示所有可用合同模板 |
| /form/:templateId | 表单填写页 | 分步表单 + 实时预览 |
| /preview/:recordId | 合同预览页 | 完整合同展示 + PDF导出 |
| /history | 历史记录页 | 所有已生成合同列表 |

### 后端API路由
| 方法 | 路径 | 功能说明 |
|------|------|----------|
| GET | /api/templates | 获取所有模板列表 |
| GET | /api/templates/:id | 获取单个模板详情 |
| GET | /api/records | 获取所有历史记录 |
| GET | /api/records/:id | 获取单条记录详情 |
| POST | /api/records | 创建新的合同记录 |
| PUT | /api/records/:id | 更新合同记录 |
| DELETE | /api/records/:id | 删除合同记录 |

## 4. API数据类型定义

```typescript
// 合同模板类型
interface Template {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  fields: TemplateField[];
  contentTemplate: string;
  createdAt: string;
}

interface TemplateField {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'number' | 'select';
  step: number;
  required: boolean;
  placeholder?: string;
  options?: string[];
  defaultValue?: string;
}

// 合同记录类型
interface ContractRecord {
  id: string;
  templateId: string;
  templateName: string;
  fieldValues: Record<string, string>;
  generatedContent: string;
  createdAt: string;
  updatedAt: string;
}

// API 响应格式
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
```

## 5. 服务端架构

```mermaid
graph LR
    A["Client (React)"] --> B["Express Server"]
    B --> C["Router Layer"]
    C --> D["Controller Layer"]
    D --> E["Service Layer"]
    E --> F["Repository Layer"]
    F --> G["SQLite Database"]
```

## 6. 数据模型

### 6.1 ER图

```mermaid
erDiagram
    TEMPLATE {
        string id PK
        string name
        string description
        string icon
        string category
        text fields
        text contentTemplate
        datetime createdAt
    }
    
    CONTRACT_RECORD {
        string id PK
        string templateId FK
        string templateName
        text fieldValues
        text generatedContent
        datetime createdAt
        datetime updatedAt
    }
    
    TEMPLATE ||--o{ CONTRACT_RECORD : has
```

### 6.2 DDL语句

```sql
-- 模板表
CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  category TEXT,
  fields TEXT NOT NULL, -- JSON字符串
  contentTemplate TEXT NOT NULL,
  createdAt TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 合同记录表
CREATE TABLE IF NOT EXISTS contract_records (
  id TEXT PRIMARY KEY,
  templateId TEXT NOT NULL,
  templateName TEXT NOT NULL,
  fieldValues TEXT NOT NULL, -- JSON字符串
  generatedContent TEXT NOT NULL,
  createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
  updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (templateId) REFERENCES templates(id)
);

-- 初始数据：租房合同模板
INSERT INTO templates (id, name, description, icon, category, fields, contentTemplate) VALUES 
('rental', '房屋租赁合同', '适用于住宅、商铺等房屋租赁场景', '🏠', '房产', 
'[{"id":"partyA_name","name":"partyA_name","label":"甲方（出租方）姓名","type":"text","step":1,"required":true},{"id":"partyA_idcard","name":"partyA_idcard","label":"甲方身份证号","type":"text","step":1,"required":true},{"id":"partyA_phone","name":"partyA_phone","label":"甲方联系电话","type":"text","step":1,"required":true},{"id":"partyB_name","name":"partyB_name","label":"乙方（承租方）姓名","type":"text","step":2,"required":true},{"id":"partyB_idcard","name":"partyB_idcard","label":"乙方身份证号","type":"text","step":2,"required":true},{"id":"partyB_phone","name":"partyB_phone","label":"乙方联系电话","type":"text","step":2,"required":true},{"id":"house_address","name":"house_address","label":"房屋地址","type":"textarea","step":3,"required":true},{"id":"house_area","name":"house_area","label":"房屋面积（平方米）","type":"number","step":3,"required":true},{"id":"rental_start","name":"rental_start","label":"租赁开始日期","type":"date","step":3,"required":true},{"id":"rental_end","name":"rental_end","label":"租赁结束日期","type":"date","step":3,"required":true},{"id":"monthly_rent","name":"monthly_rent","label":"月租金（元）","type":"number","step":4,"required":true},{"id":"payment_method","name":"payment_method","label":"付款方式","type":"select","step":4,"required":true,"options":["押一付一","押一付三","押一付六","年付"]},{"id":"deposit","name":"deposit","label":"押金金额（元）","type":"number","step":4,"required":true},{"id":"additional_terms","name":"additional_terms","label":"其他约定条款","type":"textarea","step":5,"required":false}]',

'# 房屋租赁合同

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

日期：_________________　　　　　　日期：_________________');

-- 劳务合同模板
INSERT INTO templates (id, name, description, icon, category, fields, contentTemplate) VALUES 
('service', '劳务合同', '适用于短期劳务、兼职、服务外包等场景', '👔', '劳务',
'[{"id":"employer_name","name":"employer_name","label":"甲方（聘用方）名称","type":"text","step":1,"required":true},{"id":"employer_representative","name":"employer_representative","label":"甲方法定代表人","type":"text","step":1,"required":true},{"id":"employer_address","name":"employer_address","label":"甲方地址","type":"textarea","step":1,"required":true},{"id":"employee_name","name":"employee_name","label":"乙方（受聘方）姓名","type":"text","step":2,"required":true},{"id":"employee_idcard","name":"employee_idcard","label":"乙方身份证号","type":"text","step":2,"required":true},{"id":"employee_phone","name":"employee_phone","label":"乙方联系电话","type":"text","step":2,"required":true},{"id":"service_content","name":"service_content","label":"劳务内容","type":"textarea","step":3,"required":true},{"id":"service_location","name":"service_location","label":"劳务地点","type":"text","step":3,"required":true},{"id":"contract_start","name":"contract_start","label":"合同开始日期","type":"date","step":3,"required":true},{"id":"contract_end","name":"contract_end","label":"合同结束日期","type":"date","step":3,"required":true},{"id":"service_fee","name":"service_fee","label":"劳务报酬总额（元）","type":"number","step":4,"required":true},{"id":"payment_cycle","name":"payment_cycle","label":"支付周期","type":"select","step":4,"required":true,"options":["一次性支付","按月支付","按周支付","按完成进度支付"]},{"id":"work_hours","name":"work_hours","label":"每日工作时长（小时）","type":"number","step":4,"required":false},{"id":"responsibilities","name":"responsibilities","label":"双方责任约定","type":"textarea","step":5,"required":false}]',

'# 劳务合同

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

日期：_________________');
```
