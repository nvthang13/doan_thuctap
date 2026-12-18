import { useState } from 'react';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Col, Form, Input, InputNumber, Row, Select, Table } from 'antd';
import ErrorBox from '../../components/ErrorBox';
import FormModal from '../../components/FormModal';
import RoomImage from '../../components/RoomImage';
import RowActions from '../../components/RowActions';
import { useApi } from '../../hooks/useApi';
import { getAmenitiesApi } from '../../services/amenity.service';
import {
  createRoomTypeApi,
  deleteRoomTypeApi,
  getRoomTypesApi,
  updateRoomTypeApi,
} from '../../services/roomType.service';
import { formatCapacity, formatPrice, priceInputProps } from '../../utils/format';

const PAGE_SIZE = 10;

// Danh sách ô nhập link ảnh, bấm nút để thêm bớt ô
const ImageUrlFields = () => (
  <Form.List name="imageUrls">
    {(fields, { add, remove }) => (
      <Form.Item label="Link ảnh (ảnh đầu tiên là ảnh đại diện)">
        {fields.map((field) => (
          <Row key={field.key} gutter={8} wrap={false}>
            <Col flex="auto">
              <Form.Item
                name={field.name}
                rules={[
                  { required: true, message: 'Nhập link hoặc xóa ô này' },
                  { type: 'url', message: 'Link ảnh không hợp lệ' },
                ]}
                style={{ marginBottom: 12 }}
              >
                <Input placeholder="https://..." maxLength={500} />
              </Form.Item>
            </Col>
            <Col>
              <Button
                icon={<DeleteOutlined />}
                aria-label="Xóa link ảnh"
                onClick={() => remove(field.name)}
              />
            </Col>
          </Row>
        ))}
        {fields.length < 10 && (
          <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add('')}>
            Thêm ảnh
          </Button>
        )}
      </Form.Item>
    )}
  </Form.List>
);

// API trả amenities và images dạng danh sách object, còn form cần danh sách id và link
const toFormValues = ({ amenities = [], images = [], ...roomType }) => ({
  ...roomType,
  amenityIds: amenities.map((amenity) => amenity.id),
  imageUrls: images.map((image) => image.url),
});

const RoomTypeManagePage = () => {
  const [page, setPage] = useState(1);
  const { data, meta, error, isLoading, reload } = useApi(getRoomTypesApi, {
    page,
    limit: PAGE_SIZE,
  });
  const { data: amenities = [] } = useApi(getAmenitiesApi);
  const [editing, setEditing] = useState(null);

  const handleDeleted = () => {
    if (data.length === 1 && page > 1) setPage(page - 1);
    else reload();
  };

  const columns = [
    {
      title: 'Ảnh',
      width: 100,
      render: (_, roomType) => (
        <RoomImage className="table-thumb" src={roomType.images[0]?.url} alt={roomType.name} />
      ),
    },
    { title: 'Tên loại phòng', dataIndex: 'name' },
    { title: 'Giá mỗi đêm', dataIndex: 'pricePerNight', align: 'right', render: formatPrice },
    { title: 'Sức chứa', render: (_, roomType) => formatCapacity(roomType) },
    { title: 'Số phòng', dataIndex: 'totalRooms', align: 'right' },
    {
      title: 'Thao tác',
      width: 150,
      render: (_, roomType) => (
        <RowActions
          name={roomType.name}
          onEdit={() => setEditing(roomType)}
          onDelete={() => deleteRoomTypeApi(roomType.id)}
          onDeleted={handleDeleted}
        />
      ),
    },
  ];

  return (
    <>
      <div className="admin-toolbar">
        <h1>Loại phòng</h1>
        <Button type="primary" onClick={() => setEditing({})}>
          Thêm loại phòng
        </Button>
      </div>

      {error && <ErrorBox error={error} onRetry={reload} />}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={isLoading}
        scroll={{ x: 760 }}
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
          title={editing.id ? 'Sửa loại phòng' : 'Thêm loại phòng'}
          width={680}
          initialValues={toFormValues(editing)}
          onSubmit={(values) =>
            editing.id ? updateRoomTypeApi(editing.id, values) : createRoomTypeApi(values)
          }
          onSaved={reload}
          onClose={() => setEditing(null)}
        >
          <Form.Item
            name="name"
            label="Tên loại phòng"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên' }]}
          >
            <Input maxLength={255} />
          </Form.Item>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="pricePerNight"
                label="Giá mỗi đêm"
                rules={[{ required: true, message: 'Vui lòng nhập giá' }]}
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
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="areaM2" label="Diện tích (m²)">
                <InputNumber min={1} max={1000} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="capacity"
                label="Số khách tối đa (cả trẻ em)"
                rules={[{ required: true, message: 'Vui lòng nhập sức chứa' }]}
              >
                <InputNumber min={1} max={20} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="maxAdults"
                label="Số người lớn tối đa"
                dependencies={['capacity']}
                rules={[
                  { required: true, message: 'Vui lòng nhập số người lớn tối đa' },
                  ({ getFieldValue }) => ({
                    validator: (_, value) =>
                      value > getFieldValue('capacity')
                        ? Promise.reject(new Error('Không được lớn hơn số khách tối đa'))
                        : Promise.resolve(),
                  }),
                ]}
              >
                <InputNumber min={1} max={20} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="bedType" label="Loại giường">
                <Input maxLength={100} placeholder="1 giường đôi" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={4} maxLength={5000} />
          </Form.Item>
          <Form.Item name="amenityIds" label="Tiện nghi">
            <Select
              mode="multiple"
              allowClear
              optionFilterProp="label"
              options={amenities.map(({ id, name }) => ({ value: id, label: name }))}
            />
          </Form.Item>
          <ImageUrlFields />
        </FormModal>
      )}
    </>
  );
};

export default RoomTypeManagePage;
