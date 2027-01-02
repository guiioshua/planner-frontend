import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Vendor } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, DollarSign } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { BudgetSummaryCards } from "@/components/vendors/BudgetSummaryCards";
import { VendorTableRow } from "@/components/vendors/VendorTableRow";
import { VendorFormDialog } from "@/components/vendors/VendorFormDialog";
import { BudgetDialog } from "@/components/vendors/BudgetDialog";

export default function Vendors() {
  const { vendors, budgetStats, totalBudget, setTotalBudget, addVendor, updateVendor, deleteVendor } = useApp();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [budgetDialogOpen, setBudgetDialogOpen] = useState(false);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(v: Vendor) {
    setEditing(v);
    setDialogOpen(true);
  }

  async function handleSave(data: Omit<Vendor, "id">) {
    try {
      if (editing) {
        await updateVendor(editing.id, data);
        toast.success("Fornecedor atualizado");
      } else {
        await addVendor(data);
        toast.success("Fornecedor adicionado");
      }
      setDialogOpen(false);
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao salvar fornecedor"));
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteVendor(id);
      toast.success("Fornecedor removido");
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao remover fornecedor"));
    }
  }

  async function handleSaveBudget(value: number) {
    try {
      await setTotalBudget(value);
      toast.success("Orçamento atualizado");
      setBudgetDialogOpen(false);
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao atualizar orçamento"));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-serif">Fornecedores</h1>
        <div className="flex gap-2">
          <Button variant="outline" className="border-foreground/20" onClick={() => setBudgetDialogOpen(true)}>
            <DollarSign className="h-4 w-4 mr-2" /> Editar Orçamento
          </Button>
          <Button variant="outline" className="border-foreground/20" onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" /> Novo Fornecedor
          </Button>
        </div>
      </div>

      <BudgetSummaryCards budgetStats={budgetStats} />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Empresa</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead>Contato</TableHead>
            <TableHead>Telefone</TableHead>
            <TableHead>Preço Total</TableHead>
            <TableHead>Pago</TableHead>
            <TableHead>Saldo</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vendors.map((v) => (
            <VendorTableRow key={v.id} vendor={v} onEdit={openEdit} onDelete={handleDelete} />
          ))}
        </TableBody>
      </Table>

      <VendorFormDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} onSave={handleSave} />
      <BudgetDialog open={budgetDialogOpen} onOpenChange={setBudgetDialogOpen} currentBudget={totalBudget} budgetStats={budgetStats} onSave={handleSaveBudget} />
    </div>
  );
}
