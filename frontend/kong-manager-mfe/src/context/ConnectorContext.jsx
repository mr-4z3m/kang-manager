import { createContext, useContext, useEffect, useState } from 'react';
import client from '../api/client';

const ConnectorContext = createContext();

export const useConnector = () => useContext(ConnectorContext);

export const ConnectorProvider = ({ children }) => {
  const [connectors, setConnectors] = useState([]);
  const [activeConnector, setActiveConnector] = useState(() => {
    const saved = localStorage.getItem('activeConnector');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  const fetchConnectors = async () => {
    try {
      const response = await client.get('/kong/connectors');
      const connectorList = response.data.data || [];
      setConnectors(connectorList);
      
      // Validate active connector
      if (activeConnector) {
        const exists = connectorList.find(c => c.id === activeConnector.id);
        if (!exists) {
          setActiveConnector(null);
          localStorage.removeItem('activeConnector');
          localStorage.removeItem('activeConnectorUrl');
        } else {
           // Update active connector details in case they changed
           setActiveConnector(exists);
           localStorage.setItem('activeConnector', JSON.stringify(exists));
           localStorage.setItem('activeConnectorUrl', exists.url);
        }
      } else if (connectorList.length > 0) {
        // Auto-select first connector if none is active
        const firstConnector = connectorList[0];
        setActiveConnector(firstConnector);
        localStorage.setItem('activeConnector', JSON.stringify(firstConnector));
        localStorage.setItem('activeConnectorUrl', firstConnector.url);
      }
    } catch (error) {
      console.error('Failed to fetch connectors:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConnectors();
  }, []);

  useEffect(() => {
    if (activeConnector) {
      localStorage.setItem('activeConnector', JSON.stringify(activeConnector));
      localStorage.setItem('activeConnectorUrl', activeConnector.url);
    } else {
      localStorage.removeItem('activeConnector');
      localStorage.removeItem('activeConnectorUrl');
    }
  }, [activeConnector]);

  const addConnector = async (connector) => {
    try {
      const response = await client.post('/kong/connectors', connector);
      const newConnector = response.data.data;
      setConnectors([...connectors, newConnector]);
      // If it's the first connector, set it as active
      if (connectors.length === 0) {
        setActiveConnector(newConnector);
      }
      return newConnector;
    } catch (error) {
      console.error('Failed to add connector:', error);
    }
  };

  const removeConnector = async (id) => {
    try {
      await client.delete(`/kong/connectors/${id}`);
      const newConnectors = connectors.filter(c => c.id !== id);
      setConnectors(newConnectors);
      if (activeConnector && activeConnector.id === id) {
        setActiveConnector(null);
      }
    } catch (error) {
      console.error('Failed to delete connector:', error);
    }
  };

  return (
    <ConnectorContext.Provider value={{ connectors, activeConnector, setActiveConnector, addConnector, removeConnector, loading }}>
      {children}
    </ConnectorContext.Provider>
  );
};
