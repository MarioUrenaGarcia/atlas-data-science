---
id: tasa-de-falsos-descubrimientos
titulo: Tasa de falsos descubrimientos (FDR)
titulo_en: False discovery rate
alias:
  - FDR
  - proporción esperada de falsos descubrimientos
modulo: 6
submodulo: '6.5'
orden: 7
nivel: intermedio
prerrequisitos:
  - tasa-de-error-por-familia
etiquetas:
  - inferencia
  - comparaciones múltiples
  - FDR
  - descubrimientos
resumen: >
  Es la proporción esperada de falsos positivos entre las hipótesis rechazadas. Controlarla permite
  equivocarse en una fracción pequeña de los hallazgos y así detectar muchos más efectos que con la FWER.
formula: '\text{FDR} = \mathbb{E}\Big[\frac{V}{\max(R,\ 1)}\Big]'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: cuadricula
    pruebas: 50
    nulas: 0.8
    efecto: 3
    procedimiento: benjamini-hochberg
referencias:
  - clave: hastie-esl
  - clave: wasserman
  - clave: murphy
publicado: true
---

## Intuición

Un laboratorio prueba 200 compuestos buscando cuáles inhiben una bacteria; los que salgan positivos pasarán a una segunda fase más cuidadosa. Exigir que la lista no contenga ni un solo falso positivo, como hace la FWER, obligaría a umbrales tan estrictos que se perderían casi todos los compuestos útiles. Lo razonable es aceptar que una fracción pequeña de la lista, digamos 10 %, sean falsas alarmas.

La **tasa de falsos descubrimientos** mide justamente eso: de todas las hipótesis que se declaran descubrimientos, qué proporción se espera que sean falsas. Es la medida adecuada cuando los hallazgos son candidatos que se revisarán después, como en genómica, cribado de fármacos o búsqueda de señales en datos masivos.

## Definición

:::definicion[Tasa de falsos descubrimientos]
Sea $R$ el número de hipótesis rechazadas y $V$ cuántas de ellas son nulas verdaderas. La **proporción de falsos descubrimientos** es $V/R$ (definida como 0 si $R = 0$) y la **tasa de falsos descubrimientos** es su esperanza:
$$
\text{FDR} = \mathbb{E}\Big[\frac{V}{\max(R,\ 1)}\Big].
$$
:::

:::teorema[Relación con la FWER]
Como $V/\max(R, 1) \le \mathbf{1}\{V \ge 1\}$,
$$
\text{FDR} \le \text{FWER},
$$
con igualdad cuando todas las nulas son verdaderas, porque entonces $V = R$.
:::

:::nota[Qué significa cada símbolo]
- $R$: número de rechazos; $V$: número de falsos positivos entre ellos.
- $V/R$: proporción de falsos descubrimientos de un estudio; $\text{FDR}$: su valor esperado.
- $\mathbf{1}\{V \ge 1\}$: indicadora de al menos un falso positivo; $\text{FWER}$: su probabilidad.
:::

## Cómo usar la visualización

Familias de 50 pruebas con 10 efectos reales, analizadas con Benjamini-Hochberg al 5 %. La gráfica acumula la FWER y la FDR estimadas.

Experimentos sugeridos:

1. Reproducir: la FDR queda bajo 0.05, mientras que la FWER es bastante mayor; muchas familias tienen algún falso positivo, pero son una fracción pequeña de sus hallazgos.
2. Cambiar a Bonferroni: la FWER baja a menos de 0.05 y la potencia media cae.
3. Poner la proporción de nulas en 1: FDR y FWER coinciden, porque todo rechazo es falso.

## Ejemplo

De 200 compuestos, un procedimiento declara 40 descubrimientos; en la segunda fase se confirma que 4 de ellos no tienen efecto.

1. Proporción de falsos descubrimientos de este estudio: $V/R = 4/40 = 0.10$.
2. La FDR es el promedio de esa proporción sobre estudios repetidos; controlarla al 10 % significa que, en promedio, no más de 1 de cada 10 hallazgos es falso.
3. En el mismo estudio, la FWER se refiere a otro evento: hubo al menos un falso positivo, así que este estudio cuenta como error para la FWER.
4. Si el procedimiento no hubiera rechazado nada, la proporción sería 0 por definición.

:::figura[Cien pruebas con 20 % de efectos reales y Benjamini-Hochberg al 5 %: con pruebas independientes la FDR vale exactamente π₀α = 0.8 × 0.05 = 0.04.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 100
nulas: 0.8
efecto: 3
procedimiento: benjamini-hochberg
```
:::

## Propiedades

- **Menos estricta que la FWER:** todo procedimiento que controla la FWER controla la FDR, pero no al revés.
- **Escala con los hallazgos:** permite más falsos positivos cuando hay más descubrimientos reales.
- **Coincide con la FWER sin efectos reales:** entonces cualquier rechazo es falso y $V/R = 1$.
- **Se controla con el procedimiento de Benjamini-Hochberg** bajo independencia o dependencia positiva, y con Benjamini-Yekutieli con cualquier dependencia.

:::figura[Sin efectos reales FDR y FWER son iguales: con Benjamini-Hochberg ambas quedan bajo 0.05 (aquí 0.033).]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 50
nulas: 1
procedimiento: benjamini-hochberg
```
:::

## Errores comunes

- **Leer la FDR como probabilidad de que un hallazgo concreto sea falso.** Es un promedio sobre la lista y sobre estudios repetidos.
- **Confundirla con la tasa de falsos positivos.** La tasa de falsos positivos divide entre las nulas verdaderas ($V/m_0$); la FDR divide entre los rechazos ($V/R$).
- **Usarla cuando un solo error es grave.** En una decisión confirmatoria, como aprobar un medicamento, se controla la FWER.

:::figura[Las mismas familias sin corrección: la FDR estimada supera con mucho a 0.05.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 50
nulas: 0.8
efecto: 3
procedimiento: ninguno
```
:::

## Conexiones

Es la alternativa a la [[tasa-de-error-por-familia]] para estudios con muchas pruebas. Se controla con el [[procedimiento-de-benjamini-hochberg]] y el [[procedimiento-de-benjamini-yekutieli]], y da lugar a los [[valores-q]].

## Formulario

:::formula[Tasa de falsos descubrimientos]
$$
\text{FDR} = \mathbb{E}\Big[\frac{V}{\max(R,\ 1)}\Big]
$$

- $\text{FDR}$: tasa de falsos descubrimientos; $V$: falsos positivos; $R$: número de rechazos; $\max(R, 1)$ evita dividir entre cero.
:::

:::formula[Relación con la FWER]
$$
\text{FDR} \le \text{FWER} = P(V \ge 1)
$$

- $\text{FWER}$: tasa de error por familia; $V$: número de falsos positivos.
:::

:::formula[Tasa de falsos positivos, para contrastar]
$$
\frac{V}{m_0}
$$

- $V$: falsos positivos; $m_0$: número de nulas verdaderas. Es una proporción distinta de la FDR.
:::
