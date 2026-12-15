// src/components/Spinner.jsx
// A reusable loading spinner shown during API calls

const Spinner = () => {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',  // center horizontally
      alignItems: 'center',      // center vertically
      height: '200px'
    }}>
      <div style={{
        width: '48px',
        height: '48px',
        border: '5px solid #e2e8f0',        // light gray full circle
        borderTop: '5px solid #3b82f6',     // blue top part
        borderRadius: '50%',                 // makes it circular
        animation: 'spin 1s linear infinite' // CSS animation
      }}/>
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

export default Spinner