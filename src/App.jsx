/**
 * @file App.jsx
 * @description Orquestador principal de la aplicación "AsistQR".
 * Refactorizado para usar "MainLayout" y "useAppLogic", separando UI de Lógica.
 */

import React from 'react';
import { isDemoMode } from './config/firebase';

// --- COMPONENTES UI (Interfaz) ---
import ScannerView from './components/ScannerView';
import StudentsView from './components/StudentsView';
import TeachersView from './components/TeachersView';
import SchedulesView from './components/SchedulesView';
import LogsView from './components/LogsView';
import Notification from './components/Notification';
import ConfirmationModal from './components/ConfirmationModal';
import QRPreview from './components/QRPreview';
import MainLayout from './components/layout/MainLayout';
import AdminNav from './components/layout/AdminNav';

// --- LÓGICA DE NEGOCIO ---
import { useAppLogic } from './hooks/useAppLogic';

export default function App() {
  const {
    user,
    view, setView,
    adminTab, setAdminTab,
    errorMessage,
    notification, showNotification,
    scanStatus, setScanStatus,
    hoveredQR, setHoveredQR,
    isEditing, setIsEditing,
    currentStudent, setCurrentStudent,
    confirmation, setConfirmation,
    students, saveStudent,
    teachers, saveTeacher, deleteTeacher,
    schedules, addScheduleSlot, deleteScheduleSlot,
    logs, downloadReport,
    activeClass,
    processCode,
    handleDeleteStudent,
    handleUpdateSchedule,
    startEdit,
    updateLogComputerNumber,
    deleteLog,
    deleteLogsByPeriod,
    countLogsByPeriod
  } = useAppLogic();

  if (!user) return <div className="flex items-center justify-center h-screen text-gray-400 font-medium animate-pulse">Conectando con AsistQR...</div>;

  return (
    <MainLayout
      view={view}
      setView={setView}
      isDemoMode={isDemoMode}
      errorMessage={errorMessage}
    >
      {view === 'scanner' ? (
        <ScannerView
          onScan={processCode}
          scanStatus={scanStatus}
          onScanReset={() => setScanStatus(null)}
        />
      ) : (
        <div className="space-y-6 animate-fadeIn">
          {/* SUB-NAVEGACIÓN ADMIN */}
          <AdminNav activeTab={adminTab} setActiveTab={setAdminTab} />

          {/* CONTENIDO ADMIN */}
          <div className="min-h-[400px]">
            {adminTab === 'students' && (
              <StudentsView
                students={students}
                isEditing={isEditing}
                currentStudent={currentStudent}
                setCurrentStudent={setCurrentStudent}
                handleSaveStudent={(e) => { e.preventDefault(); saveStudent(currentStudent, isEditing, setIsEditing, setCurrentStudent); }}
                startEdit={startEdit}
                handleDeleteStudent={handleDeleteStudent}
                setIsEditing={setIsEditing}
                setHoveredQR={setHoveredQR}
                showNotification={showNotification}
              />
            )}
            {adminTab === 'teachers' && (
              <TeachersView
                teachers={teachers}
                saveTeacher={saveTeacher}
                deleteTeacher={deleteTeacher}
                setHoveredQR={setHoveredQR}
                currentActiveClass={activeClass}
              />
            )}
            {adminTab === 'schedules' && (
              <SchedulesView
                schedules={schedules}
                addScheduleSlot={addScheduleSlot}
                deleteScheduleSlot={deleteScheduleSlot}
                updateScheduleSlot={handleUpdateSchedule}
                teachers={teachers}
              />
            )}
            {adminTab === 'logs' && (
              <LogsView
                logs={logs}
                downloadReport={downloadReport}
                updateLogComputerNumber={updateLogComputerNumber}
                deleteLog={deleteLog}
                deleteLogsByPeriod={deleteLogsByPeriod}
                countLogsByPeriod={countLogsByPeriod}
              />
            )}
          </div>
        </div>
      )}

      <Notification notification={notification} />
      <ConfirmationModal
        isOpen={confirmation.isOpen}
        title={confirmation.title}
        message={confirmation.message}
        onConfirm={confirmation.onConfirm}
        onCancel={() => setConfirmation({ ...confirmation, isOpen: false })}
      />
      <QRPreview hoveredQR={hoveredQR} />
    </MainLayout>
  );
}