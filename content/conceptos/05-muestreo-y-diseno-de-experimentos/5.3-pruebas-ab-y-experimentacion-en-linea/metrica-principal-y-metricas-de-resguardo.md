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
formula: '\text{lanzar} \iff \text{IC}_{\text{principal}} > 0 \ \text{y}\ \text{IC}_{\text{resguardo}} \text{ excluye un deterioro mayor que } \Delta'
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

Para métricas de tasas, el cambio relativo de $B$ frente a $A$ se estima con $\hat{r} = (\hat{p}_B - \hat{p}_A)/\hat{p}_A$, y su intervalo se obtiene dividiendo el de la diferencia entre $\hat{p}_A$. Para un resguardo en el que aumentar es malo, la condición es
$$
\frac{U}{\hat{p}_A} < \Delta,
$$
donde $U$ es el límite superior del intervalo de la diferencia: una prueba de **no inferioridad**.

:::nota[Qué significa cada símbolo]
- $\hat{p}_A$, $\hat{p}_B$: tasas estimadas de una métrica en control y variante.
- $\hat{r}$: cambio relativo de la variante frente al control.
- $\Delta$: tolerancia de deterioro relativo de un resguardo, por ejemplo $0.10$.
- $U$: límite superior del intervalo de confianza de la diferencia $\hat{p}_B - \hat{p}_A$.
- $\text{IC}$: intervalo de confianza.
:::

## Cómo usar la visualización

Cada renglón es una métrica: el punto es el cambio relativo de la variante frente al control y la barra su intervalo de 95 %. La métrica principal es azul y los resguardos naranjas; la línea roja punteada marca el deterioro tolerado de cada resguardo. Al reproducir, los usuarios se acumulan, los intervalos se estrechan y las lecturas muestran el veredicto de cada métrica y la decisión.

Experimentos sugeridos:

- Observa que al principio ninguna métrica permite decidir: los intervalos son demasiado anchos.
- Al terminar, revisa si el intervalo de devoluciones queda completamente a la izquierda de su tolerancia; si no, el resguardo impide lanzar aunque las compras mejoren.
- Cambia la semilla: con la misma variante, el veredicto de un resguardo cercano a su tolerancia puede cambiar de un experimento a otro.

## Ejemplo

Con 40000 usuarios por variante:

1. Compra (principal): 1600 en $A$ (4.00 %) y 1728 en $B$ (4.32 %). Diferencia $0.0032$ con error estándar $0.00141$; intervalo $[0.0004,\ 0.0060]$, es decir, de 1.1 % a 14.9 % relativo. Mejora.
2. Devoluciones (resguardo, tolerancia 10 %): 800 en $A$ (2.00 %) y 860 en $B$ (2.15 %). Intervalo de la diferencia $[-0.0005,\ 0.0035]$; relativo, de $-2.4$ % a $17.4$ %.
3. El límite superior, 17.4 %, supera la tolerancia de 10 %: no se puede descartar un deterioro inaceptable.
4. Decisión: no lanzar todavía. Con más usuarios, el intervalo de devoluciones podría quedar debajo de 10 % y la variante pasaría.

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

## Errores comunes

- **Elegir la métrica principal al ver los resultados.** Se convierte en una búsqueda de la métrica que salió significativa.
- **Interpretar un resguardo "no significativo" como seguro.** Que el deterioro no sea significativo no prueba que sea pequeño; hay que comparar el intervalo con la tolerancia.
- **Definir resguardos sin tolerancia**, lo que hace imposible decidir con datos finitos.

## Conexiones

La métrica principal es la variable de respuesta de una [[prueba-a-b]], y su tamaño de efecto esperado entra en el [[poder-estadistico-en-la-planeacion-de-experimentos|análisis de poder]]. Las métricas de resguardo se evalúan con pruebas de no inferioridad, y el problema de mirar muchas métricas se relaciona con las comparaciones múltiples. La duración del experimento y el efecto mínimo detectable se fijan pensando en la métrica principal.

## Formulario

:::formula[Cambio relativo]
$$
\hat{r} = \frac{\hat{p}_B - \hat{p}_A}{\hat{p}_A}
$$

- $\hat{p}_A$, $\hat{p}_B$: tasas estimadas en control y variante.
:::

:::formula[Condición de no inferioridad de un resguardo]
$$
\frac{U}{\hat{p}_A} < \Delta
$$

- $U$: límite superior del intervalo de $\hat{p}_B - \hat{p}_A$ cuando aumentar es malo.
- $\Delta$: deterioro relativo tolerado.
:::

:::formula[Regla de decisión]
$$
\text{lanzar} \iff L_{\text{principal}} > 0 \ \text{y}\ \frac{U_{\text{resguardo}}}{\hat{p}_{A,\text{resguardo}}} < \Delta \ \text{para cada resguardo}
$$

- $L_{\text{principal}}$: límite inferior del intervalo de la métrica principal cuando aumentar es bueno.
:::
