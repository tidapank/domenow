import * as XLSX from 'xlsx';
import { DailyRecord, Task, Appointment, Contact } from '@/types/database';

export const generateExcel = (
  dailyRecord: DailyRecord, 
  tasks: Task[], 
  appointments: Appointment[], 
  contacts: Contact[], 
  userName: string
) => {
  const workbook = XLSX.utils.book_new();
  
  // Create main data sheet
  const mainData = [
    ['FICHE TODODAY', ''],
    ['Date', new Date(dailyRecord.date).toLocaleDateString('fr-FR')],
    ['Utilisateur', userName],
    ['', ''],
    ['HEURES', ''],
    ['Arrivée', dailyRecord.arrival_time || 'Non renseigné'],
    ['Départ', dailyRecord.departure_time || 'Non renseigné'],
    ['', ''],
    ['OBJECTIF JOURNALIER', ''],
    [dailyRecord.daily_objective || 'Non renseigné', ''],
    ['', ''],
    ['MÉTRIQUES', ''],
    ['Pages lues', dailyRecord.pages_read || 0],
    ['Formation', dailyRecord.training_done ? 'Oui' : 'Non'],
    ['Revenus (FCFA)', dailyRecord.income_fcfa || 0],
  ];
  
  const mainSheet = XLSX.utils.aoa_to_sheet(mainData);
  XLSX.utils.book_append_sheet(workbook, mainSheet, 'Fiche journalière');
  
  // Create tasks sheet
  const tasksData = [
    ['Tâche', 'Durée (min)', 'Priorité', 'Terminée'],
    ...tasks.map(task => [
      task.title,
      task.duration_minutes,
      task.priority,
      task.completed ? 'Oui' : 'Non'
    ])
  ];
  
  const tasksSheet = XLSX.utils.aoa_to_sheet(tasksData);
  XLSX.utils.book_append_sheet(workbook, tasksSheet, 'Tâches');
  
  // Create appointments sheet
  const appointmentsData = [
    ['Heure', 'Rendez-vous', 'Honoré'],
    ...appointments.map(appointment => [
      appointment.time,
      appointment.title,
      appointment.honored ? 'Oui' : 'Non'
    ])
  ];
  
  const appointmentsSheet = XLSX.utils.aoa_to_sheet(appointmentsData);
  XLSX.utils.book_append_sheet(workbook, appointmentsSheet, 'Rendez-vous');
  
  // Create contacts sheet
  const contactsData = [
    ['Nom', 'Téléphone', 'Notes', 'Appelé'],
    ...contacts.map(contact => [
      contact.name,
      contact.phone || '',
      contact.notes || '',
      contact.called ? 'Oui' : 'Non'
    ])
  ];
  
  const contactsSheet = XLSX.utils.aoa_to_sheet(contactsData);
  XLSX.utils.book_append_sheet(workbook, contactsSheet, 'Contacts');
  
  return workbook;
};