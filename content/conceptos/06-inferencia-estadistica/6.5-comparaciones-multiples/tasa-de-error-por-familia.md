---
id: tasa-de-error-por-familia
titulo: Tasa de error por familia (FWER)
titulo_en: Familywise error rate
alias:
  - FWER
  - error por familia
  - tasa de error de la familia
modulo: 6
submodulo: '6.5'
orden: 2
nivel: intermedio
prerrequisitos:
  - problema-de-comparaciones-multiples
etiquetas:
  - inferencia
  - comparaciones múltiples
  - FWER
  - error tipo I
resumen: >
  Es la probabilidad de cometer al menos un falso positivo en una familia de pruebas. Controlarla al nivel
  alfa garantiza que, con probabilidad 1 - alfa, ninguna de las conclusiones positivas es falsa.
formula: '\text{FWER} = P(V \ge 1)'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: cuadricula
    pruebas: 8
    nulas: 1
    procedimiento: ninguno
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

Un club deportivo evalúa a 8 jugadores jóvenes y declara "superior al promedio" a quien tenga una prueba significativa. Si en realidad ninguno es distinto del promedio, cada jugador tiene 5 % de probabilidad de ser declarado superior por azar. La pregunta que importa al club no es la de cada jugador por separado, sino la de la lista entera: ¿con qué probabilidad la lista contiene al menos un nombre equivocado?

Esa probabilidad es la **tasa de error por familia**. Controlarla al 5 % significa que, en 95 de cada 100 estudios, la lista de hallazgos no contiene ningún error. Es una garantía exigente, adecuada cuando un solo falso positivo tiene consecuencias serias, como aprobar un medicamento o declarar un defecto de fabricación.

## Definición

:::definicion[Tasa de error por familia]
Para una familia de $m$ pruebas con $V$ falsos positivos,
$$
\text{FWER} = P(V \ge 1).
$$
Un procedimiento controla la FWER al nivel $\alpha$ en sentido **fuerte** si $\text{FWER} \le \alpha$ para cualquier combinación de nulas verdaderas y falsas, y en sentido **débil** si solo lo garantiza cuando todas las nulas son verdaderas.
:::

Sin corrección y con $m_0$ nulas verdaderas independientes, $\text{FWER} = 1 - (1 - \alpha)^{m_0}$. La desigualdad de Boole da una cota que no requiere independencia:
$$
\text{FWER} \le \sum_{i \in \mathcal{H}_0} P(\text{rechazar } H_{0,i}) = m_0\,\alpha.
$$

:::nota[Qué significa cada símbolo]
- $V$: número de falsos positivos; $m$: número de pruebas; $m_0$: número de nulas verdaderas.
- $\text{FWER}$: probabilidad de al menos un falso positivo; $\alpha$: nivel buscado.
- $\mathcal{H}_0$: conjunto de índices de las nulas verdaderas; $H_{0,i}$: hipótesis nula $i$.
:::

## Cómo usar la visualización

Cada paso simula 8 pruebas sin efectos reales. Las lecturas comparan la FWER estimada con la teórica sin corrección, $1 - 0.95^8$.

Experimentos sugeridos:

1. Reproducir: la FWER estimada se acerca a 0.34, la teórica.
2. Cambiar a Bonferroni o a Šidák: la FWER baja a cerca de 0.05.
3. Subir la proporción de nulas verdaderas a la mitad con efecto 3: la FWER sin corrección baja, porque solo las nulas verdaderas pueden producir falsos positivos.

## Ejemplo

Ocho jugadores, ninguno distinto del promedio, cada uno probado al 5 %.

1. Sin corrección: $\text{FWER} = 1 - 0.95^8 = 0.337$.
2. Cota de Boole: $8 \times 0.05 = 0.40$, mayor que la verdadera porque no aprovecha la independencia.
3. Para que la FWER sea 0.05 con pruebas independientes, cada prueba debe usar $1 - 0.95^{1/8} = 0.0064$.
4. Con el umbral de Bonferroni, $0.05/8 = 0.00625$, la FWER queda en $1 - (1 - 0.00625)^8 = 0.0489$.

:::figura[Los ocho jugadores con Bonferroni: la FWER estimada queda cerca de 0.05 en lugar de 0.34.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 8
nulas: 1
procedimiento: bonferroni
```
:::

## Propiedades

- **Solo cuentan las nulas verdaderas:** con $m_0 < m$ la FWER sin corrección es $1 - (1 - \alpha)^{m_0}$, menor que con todas las nulas verdaderas.
- **Control fuerte frente a débil:** el control fuerte protege también cuando algunas nulas son falsas, que es lo habitual.
- **Bonferroni, Šidák, Holm y Hochberg** controlan la FWER en sentido fuerte (Šidák y Hochberg bajo condiciones de dependencia).
- **Implica control de la FDR:** como el cociente de falsos entre rechazos nunca excede el indicador de algún falso, $\text{FDR} \le \text{FWER}$.

:::figura[Veinte pruebas con la mitad de nulas verdaderas y sin corrección: la FWER estimada se acerca a la teórica con diez nulas, 0.40, no a la de veinte.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 20
nulas: 0.5
efecto: 3
procedimiento: ninguno
semilla: 4
```
:::

## Errores comunes

- **Confundir la FWER con el número esperado de falsos positivos.** Con 20 pruebas sin corrección se espera un falso positivo, pero la FWER es 0.64, no 1.
- **Controlar la FWER cuando basta la FDR.** En estudios exploratorios con miles de pruebas la FWER es tan estricta que casi nada se detecta.
- **Suponer que el control débil basta.** En la práctica algunas nulas son falsas y el control débil no garantiza nada sobre las verdaderas.

:::figura[Cien pruebas con 10 % de efectos reales y Bonferroni: la FWER queda bajo control, pero la potencia por prueba es baja.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 100
nulas: 0.9
efecto: 3
procedimiento: bonferroni
```
:::

## Conexiones

Formaliza el [[problema-de-comparaciones-multiples]]. Se controla con la [[correccion-de-bonferroni]], la [[correccion-de-sidak]], el [[procedimiento-de-holm]] y el [[procedimiento-de-hochberg]]. Una alternativa menos estricta es la [[tasa-de-falsos-descubrimientos]].

## Formulario

:::formula[Tasa de error por familia]
$$
\text{FWER} = P(V \ge 1)
$$

- $\text{FWER}$: tasa de error por familia; $V$: número de falsos positivos de la familia.
:::

:::formula[Sin corrección y pruebas independientes]
$$
\text{FWER} = 1 - (1 - \alpha)^{m_0}
$$

- $\alpha$: nivel de cada prueba; $m_0$: número de nulas verdaderas.
:::

:::formula[Cota de Boole]
$$
\text{FWER} \le m_0\,\alpha
$$

- $m_0$: número de nulas verdaderas; $\alpha$: nivel de cada prueba. Vale con cualquier dependencia.
:::
