'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { CustomFormSchema, DEFAULT_CUSTOM_FORMS } from '@/lib/forms/customFormSchemas';
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite';
import { recordAuditLog } from '@/lib/cms/auditLogger';

export async function getCustomForms(): Promise<CustomFormSchema[]> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'custom_forms')
      .single();

    if (error || !data?.content?.forms || !Array.isArray(data.content.forms)) {
      return DEFAULT_CUSTOM_FORMS;
    }

    return data.content.forms;
  } catch (err) {
    console.error('Error fetching custom forms:', err);
    return DEFAULT_CUSTOM_FORMS;
  }
}

export async function getCustomFormById(id: string): Promise<CustomFormSchema | null> {
  try {
    const forms = await getCustomForms();
    const found = forms.find((f) => f.id === id);
    if (found) return found;
    return DEFAULT_CUSTOM_FORMS.find((f) => f.id === id) || null;
  } catch (err) {
    console.error(`Error fetching custom form ${id}:`, err);
    return DEFAULT_CUSTOM_FORMS.find((f) => f.id === id) || null;
  }
}

export async function saveCustomForms(forms: CustomFormSchema[]) {
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from('page_content')
      .upsert(
        {
          id: 'custom_forms',
          content: {
            forms,
            updatedAt: new Date().toISOString(),
          },
        },
        { onConflict: 'id' }
      );

    if (error) {
      console.error('Error saving custom forms to Supabase:', error);
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/forms');
    revalidatePath('/admin/pages/careers');
    revalidatePath('/careers');
    revalidatePath('/contact');
    revalidatePublicSite();
    return { success: true };
  } catch (err: any) {
    console.error('Failed to save custom forms:', err);
    return { success: false, error: err?.message || 'Unknown error' };
  }
}

export async function saveSingleForm(form: CustomFormSchema) {
  try {
    const existingForms = await getCustomForms();
    const index = existingForms.findIndex((f) => f.id === form.id);
    let updated: CustomFormSchema[];

    if (index >= 0) {
      updated = [...existingForms];
      updated[index] = form;
    } else {
      updated = [form, ...existingForms];
    }

    const res = await saveCustomForms(updated);
    if (res.success) {
      const isNew = index < 0;
      recordAuditLog({
        pageId: 'custom_forms',
        page: 'Custom Forms',
        path: `/admin/forms/${form.id}`,
        action: isNew ? 'CREATE' : 'UPDATE',
        summary: `Custom Forms: ${isNew ? 'Created new form' : 'Updated form'} '${form.formTitle || form.sheetName || form.id}'`,
        oldContent: isNew ? {} : existingForms[index],
        newContent: form,
        details: {
          itemsAdded: isNew ? [{ id: form.id, title: form.formTitle, sheetName: form.sheetName }] : [],
          mode: 'publish',
        },
      }).catch((e) => console.warn('Audit log error for saveSingleForm:', e));
      revalidatePath(`/admin/forms/${form.id}`);
    }
    return res;
  } catch (err: any) {
    console.error(`Failed to save single form ${form.id}:`, err);
    return { success: false, error: err?.message || 'Unknown error' };
  }
}

export async function deleteForm(formId: string) {
  try {
    const existingForms = await getCustomForms();
    const targetForm = existingForms.find((f) => f.id === formId);
    const updated = existingForms.filter((f) => f.id !== formId);
    const res = await saveCustomForms(updated);
    if (res.success) {
      recordAuditLog({
        pageId: 'custom_forms',
        page: 'Custom Forms',
        path: '/admin/forms',
        action: 'DELETE',
        summary: `Custom Forms: Removed form '${targetForm?.formTitle || targetForm?.sheetName || formId}'`,
        oldContent: targetForm || { id: formId },
        newContent: {},
        details: {
          itemsRemoved: [{ id: formId, title: targetForm?.formTitle || targetForm?.sheetName || formId }],
          mode: 'publish',
        },
      }).catch((e) => console.warn('Audit log error for deleteForm:', e));
      revalidatePath(`/admin/forms/${formId}`);
    }
    return res;
  } catch (err: any) {
    console.error(`Failed to delete form ${formId}:`, err);
    return { success: false, error: err?.message || 'Unknown error' };
  }
}
