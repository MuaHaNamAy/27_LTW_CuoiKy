import { useId } from 'react';

const SearchBox = ({ value, onChange, placeholder = 'Tìm kiếm...' }) => {
  const id = useId();
  return (
    <div className="field" role="search">
      <label htmlFor={id}>Tìm kiếm</label>
      <input
        id={id}
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
};

export default SearchBox;