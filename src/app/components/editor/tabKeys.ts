import { Extension } from '@tiptap/react';

/*
Extension from tiptap that fixes the behavior of tab in the editor.
 */
export const TabKeys = Extension.create({
    name: 'tabKeys',

    priority: 1000,

    addKeyboardShortcuts() {
        return {
            Tab: () => {
                if (this.editor.isActive('listItem')) {
                    this.editor.commands.sinkListItem('listItem');
                    return true;
                }
                return this.editor.commands.command(({ tr }) => {
                    tr.insertText('\t');
                    return true;
                });
            },
            'Shift-Tab': () => {
                if (this.editor.isActive('listItem')) {
                    this.editor.commands.liftListItem('listItem');
                }
                return true;
            },
            // blur the editor
            Escape: () => {
                this.editor.view.dom.blur();
                return true;
            },
        };
    },
});
