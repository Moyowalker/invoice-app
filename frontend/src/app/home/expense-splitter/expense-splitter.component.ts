import { Component, OnInit } from '@angular/core';
import { GeneralService } from '../../general/general.service';

interface ExpenseEntry {
  description: string;
  amount: number;
  paidBy: string;
  participants: string[];
}

interface MemberBalance {
  name: string;
  paid: number;
  owed: number;
  net: number;
}

interface Settlement {
  from: string;
  to: string;
  amount: number;
}

@Component({
  selector: 'app-expense-splitter',
  templateUrl: './expense-splitter.component.html',
  styleUrls: ['./expense-splitter.component.css'],
  providers: [GeneralService]
})
export class ExpenseSplitterComponent implements OnInit {
  participantInput = '';
  participants: string[] = ['Alex', 'Blair', 'Casey'];

  description = '';
  amount: number;
  paidBy = 'Alex';
  selectedParticipants: { [name: string]: boolean } = {
    Alex: true,
    Blair: true,
    Casey: true
  };

  expenses: ExpenseEntry[] = [];

  constructor(private generalService: GeneralService) {}

  ngOnInit() {
    this.generalService.displaySidebar(true);
  }

  addParticipant() {
    const candidate = (this.participantInput || '').trim();
    if (!candidate || this.participants.indexOf(candidate) !== -1) {
      return;
    }

    this.participants.push(candidate);
    this.selectedParticipants[candidate] = true;

    if (!this.paidBy) {
      this.paidBy = candidate;
    }

    this.participantInput = '';
  }

  removeParticipant(name: string) {
    this.participants = this.participants.filter(member => member !== name);
    delete this.selectedParticipants[name];

    if (this.paidBy === name) {
      this.paidBy = this.participants.length ? this.participants[0] : '';
    }

    this.expenses = this.expenses
      .map(expense => {
        const updatedParticipants = expense.participants.filter(member => member !== name);
        return {
          description: expense.description,
          amount: expense.amount,
          paidBy: expense.paidBy,
          participants: updatedParticipants
        };
      })
      .filter(expense => expense.paidBy !== name && expense.participants.length > 0);
  }

  addExpense() {
    if (!this.description || !this.amount || this.amount <= 0 || !this.paidBy) {
      return;
    }

    const selected = this.participants.filter(member => this.selectedParticipants[member]);
    if (!selected.length) {
      return;
    }

    this.expenses.unshift({
      description: this.description.trim(),
      amount: Number(this.amount),
      paidBy: this.paidBy,
      participants: selected
    });

    this.description = '';
    this.amount = null;
  }

  removeExpense(index: number) {
    this.expenses.splice(index, 1);
  }

  get balances(): MemberBalance[] {
    return this.participants.map(member => {
      let paid = 0;
      let owed = 0;

      this.expenses.forEach(expense => {
        if (expense.paidBy === member) {
          paid += expense.amount;
        }

        if (expense.participants.indexOf(member) !== -1) {
          owed += expense.amount / expense.participants.length;
        }
      });

      return {
        name: member,
        paid: Number(paid.toFixed(2)),
        owed: Number(owed.toFixed(2)),
        net: Number((paid - owed).toFixed(2))
      };
    });
  }

  get totalSpent(): number {
    return Number(this.expenses.reduce((sum, expense) => sum + expense.amount, 0).toFixed(2));
  }

  get settlements(): Settlement[] {
    const creditors = this.balances
      .filter(member => member.net > 0)
      .map(member => ({ name: member.name, amount: member.net }));
    const debtors = this.balances
      .filter(member => member.net < 0)
      .map(member => ({ name: member.name, amount: Math.abs(member.net) }));

    const payments: Settlement[] = [];

    while (creditors.length && debtors.length) {
      const creditor = creditors[0];
      const debtor = debtors[0];
      const transfer = Number(Math.min(creditor.amount, debtor.amount).toFixed(2));

      payments.push({
        from: debtor.name,
        to: creditor.name,
        amount: transfer
      });

      creditor.amount = Number((creditor.amount - transfer).toFixed(2));
      debtor.amount = Number((debtor.amount - transfer).toFixed(2));

      if (creditor.amount <= 0) {
        creditors.shift();
      }
      if (debtor.amount <= 0) {
        debtors.shift();
      }
    }

    return payments;
  }
}
