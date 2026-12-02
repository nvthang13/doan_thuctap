import { useState } from 'react';
import { Button, Form, Input, InputNumber, Select, Space, Table, Tag } from 'antd';
import ErrorBox from '../../components/ErrorBox';
import FormModal from '../../components/FormModal';
import RowActions from '../../components/RowActions';
import { useApi } from '../../hooks/useApi';
import {
  createRoomApi,
  deleteRoomApi,
  getRoomsApi,
  updateRoomApi,
} from '../../services/room.service';
import { getRoomTypesApi } from '../../services/roomType.service';

// ACTIVE chỉ có nghĩa là phòng dùng được, KHÔNG có nghĩa là đang trống
const ROOM_STATUS = {
  ACTIVE: { label: 'Hoạt động', color: 'green' },
  MAINTENANCE: { label: 'Bảo trì', color: 'orange' },
};
const STATUS_OPTIONS = Object.entries(ROOM_STATUS).map(([value, { label }]) => ({ value, label }));

const RoomManagePage = () => {
  const [query, setQuery] = useState({ page: 1, limit: 10 });
  const { data, meta, error, isLoading, reload } = useApi(getRoomsApi, query);
  const { data: roomTypes = [] } = useApi(getRoomTypesApi, { limit: 100 });
  const [editing, setEditing] = useState(null);

  const roomTypeOptions = roomTypes.map(({ id, name }) => ({ value: id, label: name }));

  // Xóa dòng cuối cùng của một trang thì lùi về trang trước, không để lại trang trống
  const handleDeleted = () => {
    if (data.length === 1 && query.page > 1) setQuery({ ...query, page: query.page - 1 });
    else reload();
  };

  const columns = [
    { title: 'Số phòng', dataIndex: 'roomNumber' },
    { title: 'Tầng', dataIndex: 'floor' },
    { title: 'Loại phòng', dataIndex: ['roomType', 'name'] },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      render: (status) => <Tag color={ROOM_STATUS[status].color}>{ROOM_STATUS[status].label}</Tag>,
    },
    {
      title: 'Thao tác',
      width: 150,
      render: (_, room) => (
        <RowActions
          name={`phòng ${room.roomNumber}`}
          onEdit={() => setEditing(room)}
          onDelete={() => deleteRoomApi(room.id)}
          onDeleted={handleDeleted}
        />
      ),
    },
  ];

  return (
    <>
      <div className="admin-toolbar">
        <h1>Phòng</h1>
        <Space wrap>
          <Select
            allowClear
            placeholder="Tất cả loại phòng"
            options={roomTypeOptions}
            onChange={(roomTypeId) => setQuery({ ...query, page: 1, roomTypeId })}
            style={{ width: 200 }}
          />
          <Select
            allowClear
            placeholder="Tất cả trạng thái"
            options={STATUS_OPTIONS}
            onChange={(status) => setQuery({ ...query, page: 1, status })}
            style={{ width: 170 }}
          />
          <Button type="primary" onClick={() => setEditing({})}>
            Thêm phòng
          </Button>
        </Space>
      </div>

      {error && <ErrorBox error={error} onRetry={reload} />}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={isLoading}
        scroll={{ x: 640 }}
        pagination={{
          current: query.page,
          pageSize: query.limit,
          total: meta?.total,
          showSizeChanger: false,
          onChange: (page) => setQuery({ ...query, page }),
        }}
      />

      {editing && (
        <FormModal
          title={editing.id ? `Sửa phòng ${editing.roomNumber}` : 'Thêm phòng'}
          initialValues={{ status: 'ACTIVE', ...editing }}
          onSubmit={(values) =>
            editing.id ? updateRoomApi(editing.id, values) : createRoomApi(values)
          }
          onSaved={reload}
          onClose={() => setEditing(null)}
        >
          <Form.Item
            name="roomNumber"
            label="Số phòng"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập số phòng' }]}
          >
            <Input maxLength={20} />
          </Form.Item>
          <Form.Item name="floor" label="Tầng">
            <InputNumber min={0} max={200} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="roomTypeId"
            label="Loại phòng"
            rules={[{ required: true, message: 'Vui lòng chọn loại phòng' }]}
          >
            <Select options={roomTypeOptions} />
          </Form.Item>
          <Form.Item
            name="status"
            label="Trạng thái"
            extra="Phòng bảo trì không nhận đơn mới, đơn đã đặt vẫn giữ nguyên."
          >
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
        </FormModal>
      )}
    </>
  );
};

export default RoomManagePage;
