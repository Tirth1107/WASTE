"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Users, Plus, LogOut, Edit } from 'lucide-react'

interface ModeratorDashboardProps {
  userInfo: any
}

export default function ModeratorDashboard({ userInfo }: ModeratorDashboardProps) {
  const [stats, setStats] = useState({ groups: 0, clients: 0 })
  const [groups, setGroups] = useState<any[]>([])
  const [clients, setClients] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  // Form states
  const [newClient, setNewClient] = useState({
    name: '',
    group_id: '',
    access_code: ''
  })
  const [editingClient, setEditingClient] = useState<any>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [groupsRes, clientsRes] = await Promise.all([
        supabase.from('groups').select('*').order('created_at', { ascending: false }),
        supabase.from('clients').select(`
          *,
          groups (group_name)
        `).order('created_at', { ascending: false })
      ])

      if (groupsRes.data) setGroups(groupsRes.data)
      if (clientsRes.data) setClients(clientsRes.data)

      setStats({
        groups: groupsRes.data?.length || 0,
        clients: clientsRes.data?.length || 0
      })
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('editHubAccess')
    router.push('/')
  }

  const addClient = async () => {
    if (!newClient.name.trim() || !newClient.group_id || !newClient.access_code.trim()) return

    const { error } = await supabase
      .from('clients')
      .insert({
        client_name: newClient.name.trim(),
        group_id: newClient.group_id,
        access_code: newClient.access_code.trim()
      })

    if (!error) {
      setNewClient({
        name: '',
        group_id: '',
        access_code: ''
      })
      loadData()
    }
  }

  const updateClient = async () => {
    if (!editingClient) return

    const { error } = await supabase
      .from('clients')
      .update({
        client_name: editingClient.client_name,
        group_id: editingClient.group_id,
        active: editingClient.active
      })
      .eq('client_id', editingClient.client_id)

    if (!error) {
      setEditingClient(null)
      loadData()
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Moderator Dashboard</h1>
              <p className="text-sm text-slate-600">THE EDIT HUB - Client Management</p>
            </div>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Groups</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.groups}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.clients}</div>
            </CardContent>
          </Card>
        </div>

        {/* Clients Management */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Clients Management</CardTitle>
                <CardDescription>Add and edit clients, assign to groups</CardDescription>
              </div>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Client
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Client</DialogTitle>
                    <DialogDescription>
                      Create a new client and assign to a group
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="client-name">Client Name</Label>
                      <Input
                        id="client-name"
                        value={newClient.name}
                        onChange={(e) => setNewClient({...newClient, name: e.target.value})}
                        placeholder="Enter client name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="client-group">Group</Label>
                      <Select value={newClient.group_id} onValueChange={(value) => setNewClient({...newClient, group_id: value})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a group" />
                        </SelectTrigger>
                        <SelectContent>
                          {groups.map((group) => (
                            <SelectItem key={group.group_id} value={group.group_id}>
                              {group.group_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="client-code">Access Code</Label>
                      <Input
                        id="client-code"
                        value={newClient.access_code}
                        onChange={(e) => setNewClient({...newClient, access_code: e.target.value})}
                        placeholder="Enter client access code"
                      />
                    </div>
                    <Button onClick={addClient} className="w-full">
                      Add Client
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Access Code</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.map((client) => (
                  <TableRow key={client.client_id}>
                    <TableCell className="font-medium">{client.client_name}</TableCell>
                    <TableCell>{client.groups?.group_name}</TableCell>
                    <TableCell className="font-mono">{client.access_code}</TableCell>
                    <TableCell>
                      <Badge variant={client.active ? "secondary" : "destructive"}>
                        {client.active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingClient(client)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Edit Client</DialogTitle>
                            <DialogDescription>
                              Update client information and group assignment
                            </DialogDescription>
                          </DialogHeader>
                          {editingClient && (
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="edit-client-name">Client Name</Label>
                                <Input
                                  id="edit-client-name"
                                  value={editingClient.client_name}
                                  onChange={(e) => setEditingClient({...editingClient, client_name: e.target.value})}
                                  placeholder="Enter client name"
                                />
                              </div>
                              <div>
                                <Label htmlFor="edit-client-group">Group</Label>
                                <Select 
                                  value={editingClient.group_id} 
                                  onValueChange={(value) => setEditingClient({...editingClient, group_id: value})}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select a group" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {groups.map((group) => (
                                      <SelectItem key={group.group_id} value={group.group_id}>
                                        {group.group_name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label htmlFor="edit-client-status">Status</Label>
                                <Select 
                                  value={editingClient.active ? 'true' : 'false'} 
                                  onValueChange={(value) => setEditingClient({...editingClient, active: value === 'true'})}
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="true">Active</SelectItem>
                                    <SelectItem value="false">Inactive</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <Button onClick={updateClient} className="w-full">
                                Update Client
                              </Button>
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
