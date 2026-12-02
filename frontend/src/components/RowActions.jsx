import { App, Button, Popconfirm, Space } from 'antd';

// Hai nút Sửa / Xóa ở cuối mỗi dòng trong bảng quản trị
const RowActions = ({ name, onEdit, onDelete, onDeleted }) => {
  const { message } = App.useApp();

  const handleDelete = async () => {
    try {
      const res = await onDelete();
      message.success(res.message);
      onDeleted();
    } catch (error) {
      message.error(error.message); // ví dụ: còn phòng thuộc loại này nên không xóa được
    }
  };

  return (
    <Space>
      <Button size="small" onClick={onEdit}>
        Sửa
      </Button>
      <Popconfirm
        title={`Xóa ${name}?`}
        okText="Xóa"
        cancelText="Không"
        okButtonProps={{ danger: true }}
        onConfirm={handleDelete}
      >
        <Button size="small" danger>
          Xóa
        </Button>
      </Popconfirm>
    </Space>
  );
};

export default RowActions;
