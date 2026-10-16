
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('brainDoc', {
  getInfo: () => ipcRenderer.invoke('app:info'),

  // NEW: Check whether first-launch onboarding is complete
  getOnboardingStatus: () => ipcRenderer.invoke('onboarding:status'),

  chooseAndIndexFolder: () => ipcRenderer.invoke('folder:choose-and-index'),

  searchDocuments: (query: string) =>
    ipcRenderer.invoke('documents:search', query),

  openDocument: (path: string) =>
    ipcRenderer.invoke('documents:open', path)
})
