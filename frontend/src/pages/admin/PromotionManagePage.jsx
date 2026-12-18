import { useState } from 'react';
import {
  App,
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Radio,
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from 'antd';
import dayjs from 'dayjs';
import ErrorBox from '../../components/ErrorBox';
import FormModal from '../../components/FormModal';
import RowActions from '../../components/RowActions';
import { useApi } from '../../hooks/useApi';
import {
  createPromotionApi,
  deletePromotionApi,
  getPromotionsApi,
  updatePromotionApi,
} from '../../services/promotion.service';
import { getRoomTypesApi } from '../../services/roomType.service';
import { formatDateRange, formatPrice, priceInputProps } from '../../utils/format';
import { API_DATE } from '../../utils/stay';

const PAGE_SIZE = 10;

// So sánh chuỗi được vì dạng YYYY-MM-DD có thứ tự chữ cái trùng với thứ tự thời gian
const getState = ({ isActive, startDate, endDate }) => {
  const today = dayjs().format(API_DATE);
  if (!isActive) return { label: 'Đang tắt', color: 'default' };
  if (endDate < today) return { label: 'Hết hạn', color: 'default' };
  if (startDate > today) return { label: 'Sắp tới', color: 'blue' };
  return { label: 'Đang chạy', color: 'green' };
};

const formatDiscount = ({ discountType, discountValue, maxDiscount }) => {
  if (discountType === 'FIXED') return `${formatPrice(discountValue)} mỗi đơn`;
  return maxDiscount
    ? `${discountValue}%, tối đa ${formatPrice(maxDiscount)}`
    : `${discountValue}%`;
};

const formatRoomTypes = ({ appliesToAll, roomTypes }) => {
  if (appliesToAll) return 'Tất cả loại phòng';
  return roomTypes.map((roomType) => roomType.name).join(', ') || 'Không còn loại phòng nào';
};

// API trả startDate, endDate và roomTypes, còn form dùng 1 ô khoảng ngày và danh sách id
const toFormValues = ({ startDate, endDate, roomTypes = [], ...promotion }) => ({
  discountType: 'PERCENT',
  appliesToAll: true,
  isActive: true,
  ...promotion,
  range: startDate && [dayjs(startDate), dayjs(endDate)],
  roomTypeIds: roomTypes.map((roomType) => roomType.id),
});

const toApiValues = ({ range, ...values }) => ({
  ...values,
  startDate: range[0].format(API_DATE),
  endDate: range[1].format(API_DATE),
});

// Các ô nhập. Ô "mức giảm" đổi theo kiểu giảm, ô chọn loại phòng chỉ hiện khi cần.
const PromotionFields = ({ roomTypeOptions }) => {
  const form = Form.useFormInstance();
  const isPercent = Form.useWatch('discountType') !== 'FIXED';
  const appliesToAll = Form.useWatch('appliesToAll') !== false;

  return (
    <>
      <Form.Item
        name="name"
        label="Tên dịp lễ"
        rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên dịp lễ' }]}
      >
        <Input maxLength={255} placeholder="Ví dụ: Tết Dương lịch 2027" />
      </Form.Item>
      <Form.Item name="discountType" label="Cách giảm">
        {/* Đổi cách giảm thì xóa trống số cũ, để 15 (%) không biến thành 15 đồng */}
        <Radio.Group
          onChange={() => form.setFieldsValue({ discountValue: undefined, maxDiscount: undefined })}
        >
          <Radio value="PERCENT">Theo phần trăm</Radio>
          <Radio value="FIXED">Số tiền cố định</Radio>
        </Radio.Group>
      </Form.Item>
      {isPercent ? (
        <>
          <Form.Item
            name="discountValue"
            label="Mức giảm"
            rules={[{ required: true, message: 'Vui lòng nhập mức giảm' }]}
          >
            <InputNumber min={1} max={100} precision={0} addonAfter="%" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="maxDiscount" label="Giảm tối đa mỗi đơn (bỏ trống là không giới hạn)">
            <InputNumber
              {...priceInputProps}
              min={1}
              max={999999999}
              precision={0}
              addonAfter="₫"
              style={{ width: '100%' }}
            />
          </Form.Item>
        </>
      ) : (
        <Form.Item
          name="discountValue"
          label="Số tiền giảm mỗi đơn"
          rules={[{ required: true, message: 'Vui lòng nhập số tiền giảm' }]}
        >
          <InputNumber
            {...priceInputProps}
            min={1}
            max={999999999}
            precision={0}
            addonAfter="₫"
            style={{ width: '100%' }}
          />
        </Form.Item>
      )}
      <Form.Item
        name="range"
        label="Áp dụng cho các đêm"
        extra="Tính theo đêm khách ở, gồm cả đêm cuối."
        rules={[{ required: true, message: 'Vui lòng chọn thời gian' }]}
      >
        <DatePicker.RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item name="appliesToAll" label="Phạm vi">
        <Radio.Group>
          <Radio value>Tất cả loại phòng</Radio>
          <Radio value={false}>Chọn loại phòng</Radio>
        </Radio.Group>
      </Form.Item>
      {!appliesToAll && (
        <Form.Item
          name="roomTypeIds"
          label="Loại phòng được giảm"
          rules={[{ required: true, message: 'Chọn ít nhất 1 loại phòng' }]}
        >
          <Select mode="multiple" optionFilterProp="label" options={roomTypeOptions} />
        </Form.Item>
      )}
      <Form.Item name="isActive" label="Bật chương trình" valuePropName="checked">
        <Switch />
      </Form.Item>
    </>
  );
};

const PromotionManagePage = () => {
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const { data, meta, error, isLoading, reload } = useApi(getPromotionsApi, {
    page,
    limit: PAGE_SIZE,
  });
  const { data: roomTypes = [] } = useApi(getRoomTypesApi, { limit: 100 });
  const [editing, setEditing] = useState(null);

  const handleDeleted = () => {
    if (data.length === 1 && page > 1) setPage(page - 1);
    else reload();
  };

  // Bật/tắt dùng chung API sửa: gửi lại toàn bộ chương trình, chỉ đổi isActive
  const handleToggle = async (promotion, isActive) => {
    try {
      const values = toApiValues(toFormValues(promotion));
      const res = await updatePromotionApi(promotion.id, { ...values, isActive });
      message.success(res.message);
    } catch (err) {
      message.error(err.errors[0]?.message ?? err.message);
    }
    reload();
  };

  const columns = [
    { title: 'Tên dịp lễ', dataIndex: 'name' },
    { title: 'Mức giảm', render: (_, promotion) => formatDiscount(promotion) },
    {
      title: 'Các đêm được giảm',
      render: (_, { startDate, endDate }) => formatDateRange(startDate, endDate),
    },
    { title: 'Áp dụng', render: (_, promotion) => formatRoomTypes(promotion) },
    { title: 'Đơn đã dùng', dataIndex: 'bookingCount', align: 'right', width: 135 },
    {
      title: 'Trạng thái',
      width: 150,
      render: (_, promotion) => {
        const { label, color } = getState(promotion);
        return (
          <Space>
            <Switch
              size="small"
              checked={promotion.isActive}
              aria-label={`Bật tắt ${promotion.name}`}
              onChange={(checked) => handleToggle(promotion, checked)}
            />
            <Tag color={color}>{label}</Tag>
          </Space>
        );
      },
    },
    {
      title: 'Thao tác',
      width: 130,
      render: (_, promotion) => (
        <RowActions
          name={promotion.name}
          onEdit={() => setEditing(promotion)}
          onDelete={() => deletePromotionApi(promotion.id)}
          onDeleted={handleDeleted}
        />
      ),
    },
  ];

  return (
    <>
      <div className="admin-toolbar">
        <h1>Khuyến mãi dịp lễ</h1>
        <Button type="primary" onClick={() => setEditing({})}>
          Thêm khuyến mãi
        </Button>
      </div>
      <p className="muted">
        Mỗi đơn chỉ được áp dụng 1 chương trình, là chương trình giảm nhiều tiền nhất.
      </p>

      {error && <ErrorBox error={error} onRetry={reload} />}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={isLoading}
        scroll={{ x: 980 }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: meta?.total,
          showSizeChanger: false,
          onChange: setPage,
        }}
      />

      {editing && (
        <FormModal
          title={editing.id ? 'Sửa khuyến mãi' : 'Thêm khuyến mãi'}
          initialValues={toFormValues(editing)}
          onSubmit={(values) =>
            editing.id
              ? updatePromotionApi(editing.id, toApiValues(values))
              : createPromotionApi(toApiValues(values))
          }
          onSaved={reload}
          onClose={() => setEditing(null)}
        >
          <PromotionFields
            roomTypeOptions={roomTypes.map(({ id, name }) => ({ value: id, label: name }))}
          />
        </FormModal>
      )}
    </>
  );
};

export default PromotionManagePage;
