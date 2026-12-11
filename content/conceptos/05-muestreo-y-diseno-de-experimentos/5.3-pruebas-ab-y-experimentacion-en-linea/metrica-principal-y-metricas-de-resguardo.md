---
id: metrica-principal-y-metricas-de-resguardo
titulo: Métrica principal y métricas de resguardo
titulo_en: Primary metric and guardrail metrics
alias:
  - métrica de decisión
  - métrica de éxito
  - guardrails
  - criterio de evaluación general
modulo: 5
submodulo: '5.3'
orden: 2
nivel: intermedio
prerrequisitos:
  - prueba-a-b
relaciones:
  - tipo: relacionado
    id: poder-estadistico-en-la-planeacion-de-experimentos
etiquetas:
  - métricas
  - toma de decisiones
  - no inferioridad
  - experimentación en línea
resumen: >
  La métrica principal, elegida antes del experimento, decide si la variante es mejor; las métricas de
  resguardo vigilan que no empeore nada importante más allá de una tolerancia. Juntas forman la regla
  de decisión del experimento.
formula: '\text{lanzar} \iff L_{r,\text{principal}} > 0 \ \text{y}\ U_{r,\text{resguardo}} < \Delta'
visualizacion:
  componente: ABTestSimulator
  parametros:
    modo: metricas
    usuariosPorVariante: 40000
    semilla: 2
    metricas:
      - nombre: Compra
        tipo: principal
        tasaBase: 0.04
        efectoRelativo: 0.08
      - nombre: Devoluciones
        tipo: resguardo
        tasaBase: 0.02
        efectoRelativo: 0.05
        tolerancia: 0.1
        menorEsMejor: true
      - nombre: Errores de pago
        tipo: resguardo
        tasaBase: 0.01
        efectoRelativo: 0
        tolerancia: 0.15
        menorEsMejor: true
referencias:
  - clave: kohavi
publicado: true
---

## Intuición

Un nuevo diseño de la página de producto puede aumentar las compras y, al mismo tiempo, aumentar las devoluciones porque la foto exagera el tamaño, o aumentar los errores de pago porque el botón quedó mal colocado. Un experimento que solo mira las compras puede lanzar un cambio que hace daño en otro lado; uno que mira cincuenta métricas sin un plan encontrará alguna diferencia "significativa" por azar.

La solución es decidir de antemano qué se va a mirar y para qué. La **métrica principal** es la que define el éxito: si mejora de forma clara, la variante gana. Las **métricas de resguardo** no tienen que mejorar, pero no pueden empeorar más de lo tolerable: el diseño nuevo puede subir las devoluciones un poco, pero no más de un 10 %. Con esta regla, el experimento responde una pregunta concreta y protege lo que no se quiere romper.

## Definición

:::definicion[Métrica principal y métricas de resguardo]
La **métrica principal** de un experimento es la medida, fijada antes de empezar, cuya mejora justifica adoptar la variante. Las **métricas de resguardo** son medidas que la variante no debe deteriorar más allá de un margen de tolerancia $\Delta$ fijado de antemano. La regla de decisión típica es: adoptar la variante si el intervalo de confianza de la métrica principal excluye el cero en la dirección favorable y, para cada resguardo, el intervalo excluye un deterioro relativo mayor que $\Delta$.
:::

Para métricas de tasas, el cambio relativo de $B$ frente a $A$ se estima con
$$
\hat{r} = \frac{\hat{p}_B}{\hat{p}_A} - 1,
$$
donde $\hat{p}_A$ y $\hat{p}_B$ son las tasas observadas en control y variante. Como el divisor $\hat{p}_A$ también es aleatorio, el error estándar de $\hat{r}$ se obtiene con el **método delta**:
$$
\operatorname{Var}(\hat{r}) \approx \frac{\operatorname{Var}(\hat{p}_B)}{p_A^2} + \frac{p_B^2\,\operatorname{Var}(\hat{p}_A)}{p_A^4}, \qquad \operatorname{Var}(\hat{p}_j) = \frac{p_j(1 - p_j)}{n_j},
$$
donde $p_A$ y $p_B$ se sustituyen por sus estimaciones y $n_j$ es el número de usuarios de la variante $j$. El primer término es la variación del numerador y el segundo la del divisor. Dividir el intervalo de la diferencia entre $\hat{p}_A$ omite el segundo término y produce un intervalo demasiado angosto. El intervalo de 95 % es $\hat{r} \pm 1.96\,\operatorname{EE}_\delta$, con $\operatorname{EE}_\delta = \sqrt{\operatorname{Var}(\hat{r})}$. Para un resguardo en el que aumentar es malo, la condición de no inferioridad es
$$
U_r = \hat{r} + 1.96\,\operatorname{EE}_\delta < \Delta,
$$
donde $U_r$ es el límite superior del intervalo del cambio relativo.

:::nota[Qué significa cada símbolo]
- $\hat{p}_A$, $\hat{p}_B$: tasas estimadas de una métrica en control y variante; $p_A$, $p_B$: sus valores reales.
- $n_j$: usuarios de la variante $j$; $\operatorname{Var}(\hat{p}_j)$: varianza de la tasa estimada.
- $\hat{r}$: cambio relativo de la variante frente al control.
- $\operatorname{EE}_\delta$: error estándar de $\hat{r}$ por el método delta.
- $\Delta$: tolerancia de deterioro relativo de un resguardo, por ejemplo $0.10$.
- $U_r$, $L_r$: límites superior e inferior del intervalo de 95 % de $\hat{r}$.
:::

## Cómo usar la visualización

Cada renglón es una métrica: el punto es el cambio relativo de la variante frente al control y la barra su intervalo de 95 %. La métrica principal es azul y los resguardos naranjas; la línea roja punteada marca el deterioro tolerado de cada resguardo. Al reproducir, los usuarios se acumulan, los intervalos se estrechan y las lecturas muestran el veredicto de cada métrica y la decisión.

Experimentos sugeridos:

- Observa que al principio ninguna métrica permite decidir: los intervalos son demasiado anchos.
- Al terminar, revisa si el intervalo de devoluciones queda completamente a la izquierda de su tolerancia; si no, el resguardo impide lanzar aunque las compras mejoren.
- Cambia la semilla: con la misma variante, el veredicto de un resguardo cercano a su tolerancia puede cambiar de un experimento a otro.

## Ejemplo

Con 40000 usuarios por variante:

1. Compra (principal): 1600 en $A$ (4.00 %) y 1728 en $B$ (4.32 %), así que $\hat{r} = 0.0432/0.04 - 1 = 0.08$.
2. Varianzas de las tasas: $0.04 \cdot 0.96/40000 = 9.6 \times 10^{-7}$ y $0.0432 \cdot 0.9568/40000 = 1.03 \times 10^{-6}$.
3. Método delta: $\operatorname{Var}(\hat{r}) \approx 1.03 \times 10^{-6}/0.04^2 + 0.0432^2 \cdot 9.6 \times 10^{-7}/0.04^4 = 0.000646 + 0.000700 = 0.001346$, de modo que $\operatorname{EE}_\delta = 0.0367$.
4. Intervalo: $0.08 \pm 1.96 \cdot 0.0367$, de 0.8 % a 15.2 % relativo. Excluye el cero: mejora. Dividir el intervalo de la diferencia entre 0.04 daría un error estándar de 0.0353, menor que el correcto.
5. Devoluciones (resguardo, tolerancia 10 %): 800 en $A$ (2.00 %) y 860 en $B$ (2.15 %). $\hat{r} = 0.075$ y $\operatorname{EE}_\delta = 0.0523$; intervalo de $-2.7$ % a $17.7$ %.
6. El límite superior, 17.7 %, supera la tolerancia de 10 %: no se puede descartar un deterioro inaceptable. Decisión: no lanzar todavía. Con más usuarios, el intervalo de devoluciones podría quedar debajo de 10 % y la variante pasaría.

:::figura[Una variante que mejora la métrica principal y deja intactos los resguardos: con 80000 usuarios por variante, todos los intervalos de resguardo quedan lejos de su tolerancia.]{componente="ABTestSimulator"}
```yaml
modo: metricas
usuariosPorVariante: 80000
metricas:
  - nombre: Suscripción
    tipo: principal
    tasaBase: 0.06
    efectoRelativo: 0.1
  - nombre: Cancelación en 30 días
    tipo: resguardo
    tasaBase: 0.03
    efectoRelativo: 0
    tolerancia: 0.2
    menorEsMejor: true
  - nombre: Tiempo de carga lento
    tipo: resguardo
    tasaBase: 0.05
    efectoRelativo: -0.02
    tolerancia: 0.2
    menorEsMejor: true
```
:::

## Propiedades

- **Una sola métrica principal** mantiene la probabilidad de falso positivo en el nivel elegido; varias métricas de decisión requieren correcciones por comparaciones múltiples.
- **Los resguardos se evalúan como no inferioridad**, no como diferencia: demostrar que algo no empeoró mucho requiere un intervalo estrecho.
- **Las tasas pequeñas necesitan muchos usuarios:** un resguardo con base de 1 % tiene intervalos relativos mucho más anchos que una métrica con base de 20 %.
- **La métrica principal debe estar ligada al objetivo de largo plazo**, aunque se mida en semanas; las métricas fáciles de mover (clics) no siempre reflejan valor.

:::figura[Propiedad de las tasas pequeñas: con 20000 usuarios por variante y el mismo cambio real de 0 %, el intervalo relativo de un resguardo con base de 1 % es mucho más ancho que el de uno con base de 20 %.]{componente="ABTestSimulator"}
```yaml
modo: metricas
usuariosPorVariante: 20000
metricas:
  - nombre: Registro
    tipo: principal
    tasaBase: 0.2
    efectoRelativo: 0.05
  - nombre: Quejas (base 1 %)
    tipo: resguardo
    tasaBase: 0.01
    efectoRelativo: 0
    tolerancia: 0.1
    menorEsMejor: true
  - nombre: Abandono (base 20 %)
    tipo: resguardo
    tasaBase: 0.2
    efectoRelativo: 0
    tolerancia: 0.1
    menorEsMejor: true
```
:::

## Errores comunes

- **Elegir la métrica principal al ver los resultados.** Se convierte en una búsqueda de la métrica que salió significativa.
- **Interpretar un resguardo "no significativo" como seguro.** Que el deterioro no sea significativo no prueba que sea pequeño; hay que comparar el intervalo con la tolerancia.
- **Definir resguardos sin tolerancia**, lo que hace imposible decidir con datos finitos.

:::figura[Error de leer un resguardo "no significativo" como seguro: con 5000 usuarios por variante, los errores de pago no cambian en realidad, pero el intervalo de su cambio relativo es tan ancho que no descarta un deterioro mayor que la tolerancia de 15 %.]{componente="ABTestSimulator"}
```yaml
modo: metricas
usuariosPorVariante: 5000
semilla: 1
metricas:
  - nombre: Compra
    tipo: principal
    tasaBase: 0.04
    efectoRelativo: 0.08
  - nombre: Errores de pago
    tipo: resguardo
    tasaBase: 0.01
    efectoRelativo: 0
    tolerancia: 0.15
    menorEsMejor: true
```
:::

## Conexiones

La métrica principal es la variable de respuesta de una [[prueba-a-b]], y su tamaño de efecto esperado entra en el [[poder-estadistico-en-la-planeacion-de-experimentos|análisis de poder]]. Las métricas de resguardo se evalúan con pruebas de no inferioridad, y el problema de mirar muchas métricas se relaciona con las comparaciones múltiples. La duración del experimento y el efecto mínimo detectable se fijan pensando en la métrica principal.

## Formulario

:::formula[Cambio relativo]
$$
\hat{r} = \frac{\hat{p}_B}{\hat{p}_A} - 1
$$

- $\hat{r}$: cambio relativo estimado de la variante frente al control.
- $\hat{p}_A$, $\hat{p}_B$: tasas estimadas en control y variante.
:::

:::formula[Varianza de una tasa estimada]
$$
\operatorname{Var}(\hat{p}_j) = \frac{p_j(1 - p_j)}{n_j}
$$

- $p_j$: tasa real de la variante $j$, que se sustituye por $\hat{p}_j$.
- $n_j$: usuarios de la variante $j$.
:::

:::formula[Varianza del cambio relativo por el método delta]
$$
\operatorname{Var}(\hat{r}) \approx \frac{\operatorname{Var}(\hat{p}_B)}{p_A^2} + \frac{p_B^2\,\operatorname{Var}(\hat{p}_A)}{p_A^4}
$$

- $\operatorname{Var}(\hat{r})$: varianza aproximada del cambio relativo $\hat{r}$.
- $\operatorname{Var}(\hat{p}_A)$, $\operatorname{Var}(\hat{p}_B)$: varianzas de las tasas de control y variante.
- $p_A$, $p_B$: tasas reales, sustituidas por sus estimaciones.
- El segundo término es la variación que aporta el divisor $\hat{p}_A$.
:::

:::formula[Intervalo de 95 % del cambio relativo]
$$
[L_r,\ U_r] = \hat{r} \pm 1.96\,\operatorname{EE}_\delta, \qquad \operatorname{EE}_\delta = \sqrt{\operatorname{Var}(\hat{r})}
$$

- $L_r$, $U_r$: límites inferior y superior; $\hat{r}$: cambio relativo estimado.
- $1.96$: cuantil de la normal estándar para 95 % de confianza.
- $\operatorname{EE}_\delta$: error estándar por el método delta.
:::

:::formula[Condición de no inferioridad de un resguardo]
$$
U_r < \Delta
$$

- $U_r$: límite superior del intervalo del cambio relativo del resguardo cuando aumentar es malo.
- $\Delta$: deterioro relativo tolerado.
:::

:::formula[Regla de decisión]
$$
\text{lanzar} \iff L_{r,\text{principal}} > 0 \ \text{y}\ U_{r,\text{resguardo}} < \Delta \ \text{para cada resguardo}
$$

- $L_{r,\text{principal}}$: límite inferior del intervalo relativo de la métrica principal cuando aumentar es bueno.
- $U_{r,\text{resguardo}}$: límite superior del intervalo relativo de cada resguardo cuando aumentar es malo.
- $\Delta$: tolerancia de cada resguardo.
:::
