import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Categorie = 'Cours' | 'Transport' | 'Vie';

type Depense = {
  id: number;
  libelle: string;
  montant: number;
  categorie: Categorie;
  validee: boolean;
};

type Filtre = 'toutes' | 'en_attente';

const BUDGET_INITIAL = 200;
const CATEGORIES: Categorie[] = ['Cours', 'Transport', 'Vie'];

const DEPENSES_INITIALES: Depense[] = [
  { id: 1, libelle: 'Cahier', montant: 35, categorie: 'Cours', validee: true },
  { id: 2, libelle: 'Transport', montant: 20, categorie: 'Transport', validee: false },
  { id: 3, libelle: 'Livre', montant: 120, categorie: 'Cours', validee: true },
  { id: 4, libelle: 'Café', montant: 15, categorie: 'Vie', validee: false },
];

function formatMontant(valeur: number): string {
  return Number.isInteger(valeur) ? String(valeur) : String(valeur);
}

function validerSaisie(
  libelleBrut: string,
  montantBrut: string
):
  | { ok: true; libelle: string; montant: number }
  | { ok: false; message: string } {
  const libelleNettoye = libelleBrut.trim();
  if (!libelleNettoye) {
    return { ok: false, message: 'Veuillez saisir un libellé non vide.' };
  }

  const montantTexteNettoye = montantBrut.trim();
  if (!montantTexteNettoye) {
    return { ok: false, message: 'Veuillez saisir un montant.' };
  }

  if (!/^\d+([.,]\d{1,2})?$/.test(montantTexteNettoye)) {
    return {
      ok: false,
      message: 'Montant invalide : utilisez un nombre positif avec au maximum 2 décimales.',
    };
  }

  const montantNum = Number(montantTexteNettoye.replace(',', '.'));
  if (!Number.isFinite(montantNum) || montantNum <= 0) {
    return { ok: false, message: 'Le montant doit être strictement supérieur à 0.' };
  }

  return { ok: true, libelle: libelleNettoye, montant: montantNum };
}

export default function App() {
  const [depenses, setDepenses] = useState<Depense[]>(DEPENSES_INITIALES);
  const [prochainId, setProchainId] = useState<number>(5);

  const [libelle, setLibelle] = useState<string>('');
  const [montantTexte, setMontantTexte] = useState<string>('');
  const [categorie, setCategorie] = useState<Categorie>('Cours');
  const [erreur, setErreur] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [filtre, setFiltre] = useState<Filtre>('toutes');

  const reinitialiserFormulaire = () => {
    setLibelle('');
    setMontantTexte('');
    setCategorie('Cours');
    setErreur(null);
    setEditingId(null);
  };

  const handleValiderFormulaire = () => {
    const res = validerSaisie(libelle, montantTexte);
    if (!res.ok) {
      setErreur(res.message);
      return;
    }

    if (editingId !== null) {
      setDepenses((prev) =>
        prev.map((d) =>
          d.id === editingId
            ? {
                ...d,
                libelle: res.libelle,
                montant: res.montant,
                categorie,
              }
            : d
        )
      );
      reinitialiserFormulaire();
      return;
    }

    const nouvelleDepense: Depense = {
      id: prochainId,
      libelle: res.libelle,
      montant: res.montant,
      categorie,
      validee: false,
    };

    setDepenses((prev) => [...prev, nouvelleDepense]);
    setProchainId((prev) => prev + 1);
    reinitialiserFormulaire();
  };

  const handleCommencerModification = (depense: Depense) => {
    setEditingId(depense.id);
    setLibelle(depense.libelle);
    setMontantTexte(formatMontant(depense.montant));
    setCategorie(depense.categorie);
    setErreur(null);
  };

  const handleToggleValidation = (id: number) => {
    setDepenses((prev) =>
      prev.map((d) => (d.id === id ? { ...d, validee: !d.validee } : d))
    );
  };

  const handleSupprimer = (id: number) => {
    setDepenses((prev) => prev.filter((d) => d.id !== id));
    if (editingId === id) {
      reinitialiserFormulaire();
    }
  };
  const nombreDepenses = depenses.length;
  const totalGeneral = depenses.reduce((acc, d) => acc + d.montant, 0);
  const totalValide = depenses
    .filter((d) => d.validee)
    .reduce((acc, d) => acc + d.montant, 0);
  const totalEnAttente = depenses
    .filter((d) => !d.validee)
    .reduce((acc, d) => acc + d.montant, 0);

  const ecartBudget = BUDGET_INITIAL - totalGeneral;
  const budgetEstDepasse = ecartBudget < 0;
  const messageBudget = budgetEstDepasse
    ? `Budget dépassé de ${formatMontant(Math.abs(ecartBudget))} MAD`
    : `Budget restant : ${formatMontant(ecartBudget)} MAD`;

  const depensesVisibles =
    filtre === 'en_attente' ? depenses.filter((d) => !d.validee) : depenses;

  const enModeEdition = editingId !== null;

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.titre}>CampusBudget</Text>

      <View style={styles.statsCard}>
        <Text style={styles.statsMain}>Total : {formatMontant(totalGeneral)} MAD</Text>
        <Text style={[styles.budgetText, budgetEstDepasse && styles.budgetDepasse]}>
          {messageBudget}
        </Text>
        <Text style={styles.statsDetail}>
          Dépenses : {nombreDepenses} • Validées : {formatMontant(totalValide)} MAD • En attente :{' '}
          {formatMontant(totalEnAttente)} MAD
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.sectionLabel}>
          {enModeEdition ? `Modification (#${editingId})` : 'Nouvelle dépense'}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Libellé (ex: Photocopies)"
          value={libelle}
          onChangeText={setLibelle}
        />

        <TextInput
          style={styles.input}
          placeholder="Montant en MAD (ex: 12,5)"
          keyboardType="decimal-pad"
          value={montantTexte}
          onChangeText={setMontantTexte}
        />

        <View style={styles.catRow}>
          {CATEGORIES.map((cat) => {
            const active = categorie === cat;
            return (
              <Pressable
                key={cat}
                style={[styles.catBtn, active && styles.catBtnActive]}
                onPress={() => setCategorie(cat)}
              >
                <Text style={[styles.catText, active && styles.catTextActive]}>{cat}</Text>
              </Pressable>
            );
          })}
        </View>

        {erreur ? <Text style={styles.erreurText}>{erreur}</Text> : null}

        <View style={styles.formActions}>
          <Pressable style={styles.btnPrimary} onPress={handleValiderFormulaire}>
            <Text style={styles.btnText}>{enModeEdition ? 'Enregistrer' : 'Ajouter'}</Text>
          </Pressable>

          {enModeEdition ? (
            <Pressable style={styles.btnSecondary} onPress={reinitialiserFormulaire}>
              <Text style={styles.btnSecondaryText}>Annuler</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.filterRow}>
        <Pressable
          style={[styles.filterBtn, filtre === 'toutes' && styles.filterBtnActive]}
          onPress={() => setFiltre('toutes')}
        >
          <Text style={[styles.filterText, filtre === 'toutes' && styles.filterTextActive]}>
            Toutes
          </Text>
        </Pressable>

        <Pressable
          style={[styles.filterBtn, filtre === 'en_attente' && styles.filterBtnActive]}
          onPress={() => setFiltre('en_attente')}
        >
          <Text style={[styles.filterText, filtre === 'en_attente' && styles.filterTextActive]}>
            En attente
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={depensesVisibles}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              {filtre === 'en_attente'
                ? 'Aucune dépense en attente.'
                : 'Aucune dépense enregistrée.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>
                {item.libelle} : {formatMontant(item.montant)} MAD
              </Text>
              <Text style={[styles.badge, item.validee ? styles.badgeValid : styles.badgeWait]}>
                {item.validee ? 'Validée' : 'En attente'}
              </Text>
            </View>

            <Text style={styles.cardMeta}>Catégorie : {item.categorie}</Text>

            <View style={styles.cardActions}>
              <Pressable style={styles.actionBtn} onPress={() => handleToggleValidation(item.id)}>
                <Text style={styles.actionText}>
                  {item.validee ? 'Remettre en attente' : 'Valider'}
                </Text>
              </Pressable>

              <Pressable
                style={styles.actionBtn}
                onPress={() => handleCommencerModification(item)}
              >
                <Text style={styles.actionText}>Modifier</Text>
              </Pressable>

              <Pressable
                style={[styles.actionBtn, styles.deleteBtn]}
                onPress={() => handleSupprimer(item.id)}
              >
                <Text style={[styles.actionText, styles.deleteText]}>Supprimer</Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 14, backgroundColor: '#f1f5f9' },
  titre: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#0f172a',
    marginBottom: 10,
  },
  statsCard: {
    backgroundColor: '#e0e7ff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  statsMain: { fontSize: 18, fontWeight: 'bold', color: '#1e1b4b' },
  budgetText: { fontSize: 15, fontWeight: '700', color: '#1d4ed8', marginTop: 2 },
  budgetDepasse: { color: '#b91c1c' },
  statsDetail: { fontSize: 12, color: '#334155', marginTop: 6, textAlign: 'center' },
  form: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 12,
    gap: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionLabel: { fontSize: 14, fontWeight: 'bold', color: '#1e293b' },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
  },
  catRow: { flexDirection: 'row', gap: 8 },
  catBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
  },
  catBtnActive: { backgroundColor: '#dbeafe', borderColor: '#1d4ed8' },
  catText: { color: '#334155', fontWeight: '600', fontSize: 13 },
  catTextActive: { color: '#1d4ed8', fontWeight: 'bold' },
  erreurText: { color: '#b91c1c', fontWeight: '600', fontSize: 13 },
  formActions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  btnPrimary: {
    flex: 1,
    backgroundColor: '#1d4ed8',
    padding: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 },
  btnSecondary: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnSecondaryText: { color: '#1e293b', fontWeight: 'bold', fontSize: 14 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  filterBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
  },
  filterBtnActive: { backgroundColor: '#1e3a8a', borderColor: '#1e3a8a' },
  filterText: { fontWeight: '600', color: '#334155' },
  filterTextActive: { color: '#ffffff', fontWeight: 'bold' },
  card: {
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: { fontWeight: 'bold', fontSize: 15, color: '#0f172a', flex: 1 },
  badge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeValid: { backgroundColor: '#dcfce7', color: '#166534' },
  badgeWait: { backgroundColor: '#fef3c7', color: '#92400e' },
  cardMeta: { fontSize: 13, color: '#475569', marginTop: 4, marginBottom: 8 },
  cardActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionBtn: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  actionText: { fontSize: 12, fontWeight: '600', color: '#0f172a' },
  deleteBtn: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },
  deleteText: { color: '#b91c1c' },
  emptyBox: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyText: { color: '#475569', fontWeight: '600' },
});
