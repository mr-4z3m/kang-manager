
const AdvancedList = () => {
  return (
    <div style={{ padding: '1rem' }}>
      <h2>Advanced Settings</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '8px' }}>
          <h3>Upstreams</h3>
          <p>Manage Load Balancing</p>
          <button>Manage</button>
        </div>
        <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '8px' }}>
          <h3>Certificates</h3>
          <p>Manage SSL Certificates</p>
          <button>Manage</button>
        </div>
        <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '8px' }}>
          <h3>Vaults</h3>
          <p>Manage Secrets</p>
          <button>Manage</button>
        </div>
        <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '8px' }}>
          <h3>Keys</h3>
          <p>Manage Encryption Keys</p>
          <button>Manage</button>
        </div>
      </div>
    </div>
  );
};

export default AdvancedList;
