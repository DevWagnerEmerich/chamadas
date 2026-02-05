import { useState, useEffect } from 'react';
import {
  Check, X, Users, Calendar, Sun, Sunset,
  Wifi, WifiOff, RefreshCw, UserPlus, Trash2,
  Save, Camera
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { initialClasses } from './data';

function App() {
  // --- State ---
  const [classes, setClasses] = useState(initialClasses);
  const [selectedClassId, setSelectedClassId] = useState(initialClasses[0].id);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [period, setPeriod] = useState(new Date().getHours() < 12 ? 'morning' : 'afternoon');
  const [attendance, setAttendance] = useState({});
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newStudentName, setNewStudentName] = useState("");

  // --- Effects ---

  // Load from LocalStorage
  useEffect(() => {
    const storedAttendance = localStorage.getItem('chamada_attendance');
    const storedClasses = localStorage.getItem('chamada_classes');

    if (storedAttendance) setAttendance(JSON.parse(storedAttendance));
    if (storedClasses) setClasses(JSON.parse(storedClasses));

    // Online/Offline listeners
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem('chamada_attendance', JSON.stringify(attendance));
    localStorage.setItem('chamada_classes', JSON.stringify(classes));
  }, [attendance, classes]);

  // Mock Sync when online
  useEffect(() => {
    if (isOnline) {
      setIsSyncing(true);
      // Simulate API call
      setTimeout(() => setIsSyncing(false), 2000);
    }
  }, [attendance, isOnline]);

  // --- Helpers ---
  const getAttendanceKey = (cId, d, p) => `${cId}_${d}_${p}`;

  const currentClass = classes.find(c => c.id === selectedClassId);
  const currentKey = getAttendanceKey(selectedClassId, date, period);
  const currentAttendance = attendance[currentKey] || {};

  const handleMark = (studentId, status) => {
    setAttendance(prev => ({
      ...prev,
      [currentKey]: {
        ...prev[currentKey],
        [studentId]: status
      }
    }));
  };

  const autofillAfternoon = () => {
    if (period !== 'afternoon') return;
    const morningKey = getAttendanceKey(selectedClassId, date, 'morning');
    const morningAttendance = attendance[morningKey] || {};

    // Check if morning is fully present (or at least exists)
    // The requirement says: "se todos estiverem presentes a tarde os mesmos da chamada de maha de a possibilidade de autopreenchar"
    // I'll just copy morning to afternoon.
    if (Object.keys(morningAttendance).length === 0) {
      alert("Não há chamada registrada para a manhã.");
      return;
    }

    setAttendance(prev => ({
      ...prev,
      [currentKey]: { ...morningAttendance }
    }));
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;

    const newStudent = {
      number: (currentClass.students.length + 1), // Simple auto-increment
      name: newStudentName.toUpperCase(),
      id: crypto.randomUUID() // Ensure unique ID for new students
    };

    const updatedClasses = classes.map(c => {
      if (c.id === selectedClassId) {
        return { ...c, students: [...c.students, newStudent] };
      }
      return c;
    });

    setClasses(updatedClasses);
    setNewStudentName("");
    setShowAddStudent(false);
  };

  const handleRemoveStudent = (studentId) => {
    if (!confirm("Tem certeza que deseja remover este aluno?")) return;

    const updatedClasses = classes.map(c => {
      if (c.id === selectedClassId) {
        return { ...c, students: c.students.filter(s => (s.id || s.name) !== studentId) }; // Handle legacy data without ID
      }
      return c;
    });
    setClasses(updatedClasses);
  };

  // Helper to get ID (some initial data only has name/number, use name as fallback ID if no ID)
  const getStudentId = (s) => s.id || s.name;

  const handleScreenshot = async () => {
    const element = document.getElementById('attendance-list');
    if (!element) return;

    try {
      const canvas = await html2canvas(element, {
        backgroundColor: getComputedStyle(document.body).getPropertyValue('--bg').trim(),
        scale: 2 // Better quality
      });

      const link = document.createElement('a');
      link.download = `Chamada_${currentClass.name.replace(/\s+/g, '_')}_${date}_${period}.png`;
      link.href = canvas.toDataURL();
      link.click();
    } catch (err) {
      console.error("Erro ao tirar print:", err);
      alert("Não foi possível tirar o print.");
    }
  };

  const handleExportData = () => {
    const data = {
      attendance,
      classes,
      timestamp: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Backup_Chamada_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  const handleImportData = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.attendance && data.classes) {
          if (confirm("Isso substituirá todos os dados atuais pelos do backup. Deseja continuar?")) {
            setAttendance(data.attendance);
            setClasses(data.classes);
            alert("Dados restaurados com sucesso!");
          }
        } else {
          alert("Arquivo de backup inválido.");
        }
      } catch (err) {
        alert("Erro ao ler arquivo de backup.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="app-container">
      {/* Header & Sync Status */}
      <div className="sync-indicator">
        <div className={`sync-dot ${isOnline ? 'online' : 'offline'} ${isSyncing ? 'syncing' : ''}`} />
        <span>{isSyncing ? 'Sincronizando...' : isOnline ? 'Online' : 'Offline (Salvo Localmente)'}</span>
      </div>

      <header className="header">
        <h1>Chamada Escolar</h1>
        <p className="text-muted">Gestão de Frequência Diária</p>
      </header>

      {/* Controls */}
      <div className="card controls">
        <div className="control-row">
          <div style={{ flex: 1 }}>
            <label className="text-muted text-sm">Data</label>
            <div className="input-with-icon">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <label className="text-muted text-sm">Período</label>
            <div className="flex gap-2 mt-1">
              <button
                className={`btn ${period === 'morning' ? 'btn-primary' : 'btn-outline'} flex-1`}
                onClick={() => setPeriod('morning')}
              >
                <Sun size={18} /> Manhã
              </button>
              <button
                className={`btn ${period === 'afternoon' ? 'btn-primary' : 'btn-outline'} flex-1`}
                onClick={() => setPeriod('afternoon')}
              >
                <Sunset size={18} /> Tarde
              </button>
            </div>
          </div>
        </div>

        <div>
          <label className="text-muted text-sm">Turma</label>
          <div className="flex gap-2 mt-1 overflow-x-auto">
            {classes.map(c => (
              <button
                key={c.id}
                className={`btn ${selectedClassId === c.id ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setSelectedClassId(c.id)}
              >
                <Users size={18} /> {c.name}
              </button>
            ))}
          </div>
        </div>

        {period === 'afternoon' && (
          <button className="btn btn-outline w-full" onClick={autofillAfternoon}>
            <RefreshCw size={18} /> Repetir Chamada da Manhã
          </button>
        )}
      </div>

      {/* Student List */}
      <div id="attendance-list" className="student-list mb-20">
        <div className="flex justify-between items-center mb-2" data-html2canvas-ignore>
          <div className="flex gap-2 items-center">
            <h2 className="font-bold text-lg">{currentClass.name} - {new Date(date).toLocaleDateString()} ({period === 'morning' ? 'Manhã' : 'Tarde'})</h2>
          </div>
          <div className="flex gap-2">
            <button
              className="btn btn-sm btn-outline"
              onClick={handleScreenshot}
              title="Salvar como Imagem"
            >
              <Camera size={16} />
            </button>
            <button
              className="btn btn-sm btn-outline"
              onClick={() => setShowAddStudent(!showAddStudent)}
            >
              <UserPlus size={16} />
            </button>
          </div>
        </div>

        {showAddStudent && (
          <form onSubmit={handleAddStudent} className="card mb-4 p-4 bg-slate-50 dark:bg-slate-800">
            <input
              autoFocus
              placeholder="Nome do Aluno"
              value={newStudentName}
              onChange={e => setNewStudentName(e.target.value)}
              className="mb-2"
            />
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setShowAddStudent(false)} className="btn btn-outline text-sm">Cancelar</button>
              <button type="submit" className="btn btn-primary text-sm">Adicionar</button>
            </div>
          </form>
        )}

        {currentClass.students.map((student) => {
          const sId = getStudentId(student);
          const status = currentAttendance[sId]; // 'P', 'A', or undefined

          return (
            <div key={sId} className="student-item">
              <div className="flex-1">
                <div className="font-bold">
                  {/* {student.number ? <span className="text-muted mr-2">#{student.number}</span> : null} */}
                  {student.name}
                </div>
              </div>

              <div className="status-toggle">
                <button
                  className={`status-btn present ${status === 'P' ? 'active' : ''}`}
                  onClick={() => handleMark(sId, 'P')}
                >
                  <Check size={20} />
                </button>
                <button
                  className={`status-btn absent ${status === 'A' ? 'active' : ''}`}
                  onClick={() => handleMark(sId, 'A')}
                >
                  <X size={20} />
                </button>
                <button
                  className="p-2 text-red-300 hover:text-red-500 transition-colors"
                  onClick={() => handleRemoveStudent(sId)}
                  title="Remover Aluno"
                  data-html2canvas-ignore
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 mb-8 text-center" data-html2canvas-ignore>
        <p className="text-muted text-sm mb-2">Gerenciar Dados</p>
        <div className="flex justify-center gap-2">
          <button className="btn btn-sm btn-outline" onClick={handleExportData}>
            📥 Baixar Backup
          </button>
          <label className="btn btn-sm btn-outline cursor-pointer">
            📤 Restaurar Backup
            <input type="file" className="hidden" accept=".json" onChange={handleImportData} />
          </label>
        </div>
      </div>

      {/* FAB (Floating Save/Action) - Actually Autosave is usually better, but a visual confirm helps */}
      <button className="fab" onClick={() => alert("Dados salvos automaticamente!")}>
        <Save size={24} />
      </button>

    </div>
  );
}

export default App;
