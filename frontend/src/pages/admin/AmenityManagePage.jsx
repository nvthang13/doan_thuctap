import { useState } from 'react';
import { Button, Form, Input, Table } from 'antd';
import ErrorBox from '../../components/ErrorBox';
import FormModal from '../../components/FormModal';
import RowActions from '../../components/RowActions';
import { useApi } from '../../hooks/useApi';
import {
  createAmenityApi,
  deleteAmenityApi,
  getAmenitiesApi,
  updateAmenityApi,
} from '../../services/amenity.service';

const AmenityManagePage = () => {
  const { data, error, isLoading, reload } = useApi(getAmenitiesApi);
  // null: đóng cửa sổ, {}: đang thêm mới, { id, ... }: đang sửa
  const [editing, setEditing] = useState(null);

  const columns = [
    { title: 'Tên tiện nghi', dataIndex: 'name' },
    {
      title: 'Thao tác',
      width: 150,
      render: (_, amenity) => (
        <RowActions
          name={amenity.name}
          onEdit={() => setEditing(amenity)}
          onDelete={() => deleteAmenityApi(amenity.id)}
          onDeleted={reload}
        />
      ),
    },
  ];

  return (
    <>
      <div className="admin-toolbar">
        <h1>Tiện nghi</h1>
        <Button type="primary" onClick={() => setEditing({})}>
          Thêm tiện nghi
        </Button>
      </div>

      {error && <ErrorBox error={error} onRetry={reload} />}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={isLoading}
        pagination={false}
        scroll={{ x: 400 }}
      />

      {editing && (
        <FormModal
          title={editing.id ? 'Sửa tiện nghi' : 'Thêm tiện nghi'}
          initialValues={editing}
          onSubmit={(values) =>
            editing.id ? updateAmenityApi(editing.id, values) : createAmenityApi(values)
          }
          onSaved={reload}
          onClose={() => setEditing(null)}
        >
          <Form.Item
            name="name"
            label="Tên tiện nghi"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên' }]}
          >
            <Input maxLength={100} />
          </Form.Item>
        </FormModal>
      )}
    </>
  );
};

export default AmenityManagePage;
