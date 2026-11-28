// Command analyzer reads one Go source file on standard input and prints, as JSON, the facts
// that source checks look for (G-004): declarations, assignments, calls, control flow,
// operators and literals. It runs in the same WASI sandbox as learner programs and uses only the
// standard library parser, so comments and string contents never count as code.
package main

import (
	"encoding/json"
	"go/ast"
	"go/parser"
	"go/token"
	"io"
	"os"
	"strconv"
)

type assign struct {
	Name string `json:"name"`
	Op   string `json:"op"`
}

type facts struct {
	ParseError     *string  `json:"parseError"`
	Imports        []string `json:"imports"`
	FuncDecls      []string `json:"funcDecls"`
	ShortVarDecls  []string `json:"shortVarDecls"`
	VarDecls       []string `json:"varDecls"`
	ConstDecls     []string `json:"constDecls"`
	Assigns        []assign `json:"assigns"`
	Calls          []string `json:"calls"`
	For            int      `json:"for"`
	Range          int      `json:"range"`
	If             int      `json:"if"`
	Switch         int      `json:"switch"`
	BinaryOps      []string `json:"binaryOps"`
	StringLiterals []string `json:"stringLiterals"`
	NumberLiterals []string `json:"numberLiterals"`
}

func exprName(e ast.Expr) string {
	switch v := e.(type) {
	case *ast.Ident:
		return v.Name
	case *ast.SelectorExpr:
		if x := exprName(v.X); x != "" {
			return x + "." + v.Sel.Name
		}
	case *ast.IndexExpr:
		return exprName(v.X)
	case *ast.StarExpr:
		return exprName(v.X)
	case *ast.ParenExpr:
		return exprName(v.X)
	}
	return ""
}

func main() {
	src, err := io.ReadAll(os.Stdin)
	if err != nil {
		os.Exit(1)
	}
	out := facts{
		Imports: []string{}, FuncDecls: []string{}, ShortVarDecls: []string{}, VarDecls: []string{},
		ConstDecls: []string{}, Assigns: []assign{}, Calls: []string{}, BinaryOps: []string{},
		StringLiterals: []string{}, NumberLiterals: []string{},
	}
	fset := token.NewFileSet()
	file, err := parser.ParseFile(fset, "main.go", src, parser.SkipObjectResolution)
	if err != nil {
		msg := err.Error()
		out.ParseError = &msg
	}
	if file != nil {
		for _, imp := range file.Imports {
			if path, err := strconv.Unquote(imp.Path.Value); err == nil {
				out.Imports = append(out.Imports, path)
			}
		}
		ast.Inspect(file, func(n ast.Node) bool {
			switch v := n.(type) {
			case *ast.ImportSpec:
				return false // import paths are not string literals of the program
			case *ast.FuncDecl:
				out.FuncDecls = append(out.FuncDecls, v.Name.Name)
			case *ast.AssignStmt:
				for _, lhs := range v.Lhs {
					name := exprName(lhs)
					if name == "" || name == "_" {
						continue
					}
					if v.Tok == token.DEFINE {
						out.ShortVarDecls = append(out.ShortVarDecls, name)
					} else {
						out.Assigns = append(out.Assigns, assign{Name: name, Op: v.Tok.String()})
					}
				}
			case *ast.IncDecStmt:
				if name := exprName(v.X); name != "" {
					out.Assigns = append(out.Assigns, assign{Name: name, Op: v.Tok.String()})
				}
			case *ast.GenDecl:
				for _, spec := range v.Specs {
					vs, ok := spec.(*ast.ValueSpec)
					if !ok {
						continue
					}
					for _, id := range vs.Names {
						if v.Tok == token.VAR {
							out.VarDecls = append(out.VarDecls, id.Name)
						} else if v.Tok == token.CONST {
							out.ConstDecls = append(out.ConstDecls, id.Name)
						}
					}
				}
			case *ast.CallExpr:
				if name := exprName(v.Fun); name != "" {
					out.Calls = append(out.Calls, name)
				}
			case *ast.ForStmt:
				out.For++
			case *ast.RangeStmt:
				out.Range++
			case *ast.IfStmt:
				out.If++
			case *ast.SwitchStmt, *ast.TypeSwitchStmt:
				out.Switch++
			case *ast.BinaryExpr:
				out.BinaryOps = append(out.BinaryOps, v.Op.String())
			case *ast.BasicLit:
				switch v.Kind {
				case token.STRING, token.CHAR:
					if s, err := strconv.Unquote(v.Value); err == nil {
						out.StringLiterals = append(out.StringLiterals, s)
					}
				case token.INT, token.FLOAT:
					out.NumberLiterals = append(out.NumberLiterals, v.Value)
				}
			}
			return true
		})
	}
	enc := json.NewEncoder(os.Stdout)
	enc.SetEscapeHTML(false)
	_ = enc.Encode(out)
}
