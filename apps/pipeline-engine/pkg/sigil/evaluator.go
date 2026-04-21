package sigil

import (
	"context"
	"fmt"
	"reflect"
	"regexp"
	"strings"

	"github.com/google/cel-go/cel"
)

// Result is the output of evaluating one assertion against one signal.
type Result struct {
	AssertionID string
	SignalID    string
	Status      string // "pass" | "fail" | "error"
	Message     string
	Detail      map[string]interface{}
}

// Evaluate runs all assertions in a spec against a signal.
func Evaluate(ctx context.Context, spec *SigilSpec, signal map[string]interface{}) []Result {
	var results []Result

	for _, assertion := range spec.Assertions {
		if !matches(assertion.Match, signal) {
			continue
		}

		result := Result{
			AssertionID: assertion.ID,
			SignalID:    fmt.Sprintf("%v", signal["id"]),
			Detail:      map[string]interface{}{},
		}

		allPass := true
		var failMessages []string

		for _, clause := range assertion.Expect {
			pass, msg, err := evalClause(ctx, clause, signal)
			if err != nil {
				result.Status = "error"
				result.Message = fmt.Sprintf("clause eval error: %s", err)
				allPass = false
				break
			}
			if !pass {
				allPass = false
				failMessages = append(failMessages, fmt.Sprintf("%s %s %v: %s",
					clause.Field, clause.Operator, clause.Value, msg))
			}
			result.Detail[clause.Field] = map[string]interface{}{
				"op": clause.Operator, "pass": pass,
			}
		}

		if allPass {
			result.Status = "pass"
			result.Message = "all clauses passed"
		} else if result.Status != "error" {
			result.Status = "fail"
			result.Message = strings.Join(failMessages, "; ")
		}

		results = append(results, result)
	}

	return results
}

func matches(match MatchSpec, signal map[string]interface{}) bool {
	if match.Source != "" && match.Source != "*" {
		src, _ := signal["source"].(string)
		if !globMatch(match.Source, src) {
			return false
		}
	}
	if match.Type != "" && match.Type != "*" {
		typ, _ := signal["type"].(string)
		if !globMatch(match.Type, typ) {
			return false
		}
	}
	if len(match.Tags) > 0 {
		sigTags, _ := signal["tags"].([]interface{})
		tagSet := map[string]bool{}
		for _, t := range sigTags {
			tagSet[fmt.Sprintf("%v", t)] = true
		}
		for _, required := range match.Tags {
			if !tagSet[required] {
				return false
			}
		}
	}
	return true
}

func evalClause(ctx context.Context, clause ExpectClause, signal map[string]interface{}) (bool, string, error) {
	val := getNestedField(signal, clause.Field)

	switch clause.Operator {
	case "exists":
		if val == nil {
			return false, fmt.Sprintf("field %q does not exist", clause.Field), nil
		}
		return true, "", nil

	case "eq":
		eq := fmt.Sprintf("%v", val) == fmt.Sprintf("%v", clause.Value)
		if !eq {
			return false, fmt.Sprintf("expected %v, got %v", clause.Value, val), nil
		}
		return true, "", nil

	case "ne":
		ne := fmt.Sprintf("%v", val) != fmt.Sprintf("%v", clause.Value)
		if !ne {
			return false, fmt.Sprintf("expected not %v", clause.Value), nil
		}
		return true, "", nil

	case "gt", "gte", "lt", "lte":
		return compareNumeric(clause.Operator, val, clause.Value)

	case "regex":
		pattern, _ := clause.Value.(string)
		strVal := fmt.Sprintf("%v", val)
		matched, err := regexp.MatchString(pattern, strVal)
		if err != nil {
			return false, "", fmt.Errorf("invalid regex: %w", err)
		}
		if !matched {
			return false, fmt.Sprintf("%q did not match regex %q", strVal, pattern), nil
		}
		return true, "", nil

	case "cel":
		return evalCEL(ctx, clause.Value, signal)

	default:
		return false, "", fmt.Errorf("unknown operator: %s", clause.Operator)
	}
}

func getNestedField(m map[string]interface{}, path string) interface{} {
	parts := strings.SplitN(path, ".", 2)
	val, ok := m[parts[0]]
	if !ok || len(parts) == 1 {
		return val
	}
	nested, ok := val.(map[string]interface{})
	if !ok {
		return nil
	}
	return getNestedField(nested, parts[1])
}

func compareNumeric(op string, a, b interface{}) (bool, string, error) {
	toFloat := func(v interface{}) (float64, bool) {
		switch n := v.(type) {
		case float64:
			return n, true
		case int:
			return float64(n), true
		case int64:
			return float64(n), true
		default:
			return 0, false
		}
	}

	af, aok := toFloat(a)
	bf, bok := toFloat(b)
	if !aok || !bok {
		return false, "", fmt.Errorf("non-numeric values for comparison: %T, %T", a, b)
	}

	var result bool
	switch op {
	case "gt":
		result = af > bf
	case "gte":
		result = af >= bf
	case "lt":
		result = af < bf
	case "lte":
		result = af <= bf
	}

	if !result {
		return false, fmt.Sprintf("%v %s %v is false", a, op, b), nil
	}
	return true, "", nil
}

func evalCEL(ctx context.Context, expr interface{}, signal map[string]interface{}) (bool, string, error) {
	exprStr, ok := expr.(string)
	if !ok {
		return false, "", fmt.Errorf("cel value must be a string expression")
	}

	env, err := cel.NewEnv(
		cel.Variable("signal", cel.MapType(cel.StringType, cel.DynType)),
	)
	if err != nil {
		return false, "", err
	}

	ast, iss := env.Compile(exprStr)
	if iss.Err() != nil {
		return false, "", iss.Err()
	}

	prg, err := env.Program(ast)
	if err != nil {
		return false, "", err
	}

	out, _, err := prg.Eval(map[string]interface{}{"signal": signal})
	if err != nil {
		return false, "", err
	}

	result, ok := out.Value().(bool)
	if !ok {
		return false, "", fmt.Errorf("CEL expression must return bool, got %s", reflect.TypeOf(out.Value()))
	}

	if !result {
		return false, fmt.Sprintf("CEL expression evaluated to false: %s", exprStr), nil
	}
	return true, "", nil
}

func globMatch(pattern, s string) bool {
	if pattern == "*" {
		return true
	}
	if strings.HasSuffix(pattern, "*") {
		return strings.HasPrefix(s, strings.TrimSuffix(pattern, "*"))
	}
	return pattern == s
}
