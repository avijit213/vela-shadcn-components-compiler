use std::collections::HashSet;

use oxc_allocator::{Allocator, Vec as OxcVec};
use oxc_ast::ast::*;

pub fn strip_directives_and_rewritten_imports<'a>(
    program: &mut Program<'a>,
    allocator: &'a Allocator,
    rewritten_specifiers: &HashSet<String>,
) {
    program.directives.retain(|d| {
        let v = d.directive.as_str();
        v != "use client" && v != "use server"
    });

    let mut kept: OxcVec<'a, Statement<'a>> = OxcVec::new_in(allocator);
    for stmt in program.body.drain(..) {
        match &stmt {
            Statement::ExpressionStatement(es) => {
                if let Expression::StringLiteral(sl) = &es.expression {
                    if sl.value == "use client" || sl.value == "use server" {
                        continue;
                    }
                }
                kept.push(stmt);
            }
            Statement::ImportDeclaration(imp) => {
                if rewritten_specifiers.contains(imp.source.value.as_str()) {
                    continue;
                }
                kept.push(stmt);
            }
            _ => kept.push(stmt),
        }
    }
    program.body = kept;
}
