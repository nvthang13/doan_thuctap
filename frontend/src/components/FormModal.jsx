import { useState } from 'react';
import { App, Form, Modal } from 'antd';
import { showFormErrors } from '../utils/formErrors';

// Cửa sổ thêm/sửa dùng chung cho các trang quản trị: lo việc kiểm tra form, gọi API,
// báo thành công hoặc đưa lỗi của backend vào đúng ô. Mỗi trang chỉ cần truyền các ô nhập (children).
//
// Trang cha chỉ render component này khi cần mở, nên mỗi lần mở là một form mới tinh.
const FormModal = ({ title, initialValues, onSubmit, onSaved, onClose, width, children }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [isSaving, setIsSaving] = useState(false);

  const handleFinish = async (values) => {
    setIsSaving(true);
    try {
      const res = await onSubmit(values);
      message.success(res.message);
      onSaved();
      onClose();
    } catch (error) {
      showFormErrors(form, error);
      message.error(error.message);
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open
      title={title}
      width={width}
      okText="Lưu"
      cancelText="Đóng"
      confirmLoading={isSaving}
      maskClosable={false}
      onOk={form.submit}
      onCancel={onClose}
    >
      <Form form={form} layout="vertical" initialValues={initialValues} onFinish={handleFinish}>
        {children}
      </Form>
    </Modal>
  );
};

export default FormModal;
