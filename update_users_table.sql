-- 为users表添加缺失的字段
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS full_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS company VARCHAR(100),
ADD COLUMN IF NOT EXISTS position VARCHAR(100);

-- 更新现有记录，将name字段的值复制到full_name字段（如果full_name为空）
UPDATE users 
SET full_name = name 
WHERE full_name IS NULL OR full_name = '';