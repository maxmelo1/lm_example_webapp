import React, { useState, useEffect } from 'react';
import * as ort from 'onnxruntime-web';

function MachadoApp() {
  const [metadata, setMetadata] = useState(null);
  const [session, setSession] = useState(null);
  const [text, setText] = useState('Comece uma frase de Machado...');
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    async function init() {
      const modelRes = await ort.InferenceSession.create('./models/machado_lstm.onnx');
      const metaRes = await fetch('./metadata.json');
      const metaData = await metaRes.json();
      
      setSession(modelRes);
      setMetadata(metaData);
      setStatus('Modelo carregado com sucesso!');
      console.log("Sessão ONNX pronta:", modelRes);
    }
    init();
  }, []);

  
  const generateText = async (prompt) => {
    if (!session || !metadata) return;
    setStatus('Escrevendo...');

    let currentText = prompt;
    let generatedPart = "";

    for (let i = 0; i < 100; i++) {
      
      let inputIds = currentText.split('').map(char => metadata.char2int[char] ?? 0);
      
      if (inputIds.length > metadata.seq_length) {
        inputIds = inputIds.slice(-metadata.seq_length);
      }

      const inputTensor = new ort.Tensor('int64', BigInt64Array.from(inputIds.map(BigInt)), [1, inputIds.length]);
      const results = await session.run({ input: inputTensor });
      
      const logits = results.output.data;
      const vocabSize = Object.keys(metadata.int2char).length;
      
      const lastCharLogits = logits.slice(-vocabSize);
      const nextId = argMax(lastCharLogits); 
      
      const nextChar = metadata.int2char[nextId.toString()] || "";
      
      generatedPart += nextChar;
      currentText += nextChar;

      setOutput(prompt + generatedPart);
    }
    setStatus('Concluído.');
  };

  
  function argMax(array) {
    let max = array[0];
    let maxIdx = 0;
    for (let i = 1; i < array.length; i++) {
      if (array[i] > max) {
        maxIdx = i;
        max = array[i];
      }
    }
    return maxIdx;
  }
  
  return (
    <div style={{ padding: '40px', fontFamily: 'serif', maxWidth: '600px', margin: 'auto' }}>
      <h1>AI Toy - Machado</h1>
      <p style={{ color: '#666' }}>Status: {status}</p>
      
      <textarea 
        value={text} 
        onChange={e => setText(e.target.value)}
        rows={3}
        style={{ width: '100%', padding: '10px', fontSize: '16px' }}
      />
      
      <br />
      
      <button 
        onClick={() => generateText(text)} 
        disabled={!session || status === 'Escrevendo...'}
        style={{ marginTop: '10px', padding: '10px 20px', cursor: 'pointer' }}
      >
        Gerar texto
      </button>

      {output && (
        <div style={{ marginTop: '30px', padding: '20px', backgroundColor: '#c2bfb6', color: '#333', borderLeft: '5px solid #b58900' }}>
          <p style={{ whiteSpace: 'pre-wrap', fontStyle: 'italic' }}>{output}</p>
        </div>
      )}
    </div>
  );
}

export default MachadoApp;