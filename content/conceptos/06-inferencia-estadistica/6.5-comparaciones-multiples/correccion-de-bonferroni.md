---
id: correccion-de-bonferroni
titulo: Corrección de Bonferroni
titulo_en: Bonferroni correction
alias:
  - ajuste de Bonferroni
  - método de Bonferroni
modulo: 6
submodulo: '6.5'
orden: 3
nivel: intermedio
prerrequisitos:
  - tasa-de-error-por-familia
etiquetas:
  - inferencia
  - comparaciones múltiples
  - FWER
  - corrección
resumen: >
  Prueba cada una de las m hipótesis al nivel alfa/m. Por la desigualdad de Boole, la probabilidad de algún
  falso positivo queda por debajo de alfa con cualquier dependencia entre las pruebas.
formula: '\text{rechazar } H_{0,i} \iff p_i \le \frac{\alpha}{m}'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: cuadricula
    pruebas: 20
    nulas: 0.5
    efecto: 3
    procedimiento: bonferroni
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

Si se dispone de una probabilidad total de error de 5 % para repartir entre $m$ pruebas, la forma más simple es dar a cada una la misma parte: $5\,\%/m$. Como la probabilidad de que ocurra alguno de varios eventos nunca supera la suma de sus probabilidades, la probabilidad de algún falso positivo queda por debajo de 5 %. No hace falta saber cómo se relacionan las pruebas entre sí.

Esa sencillez tiene un precio. Con muchas pruebas el umbral se vuelve diminuto y las pruebas pierden potencia: efectos reales moderados dejan de detectarse. Bonferroni es exacta cuando los eventos de rechazo casi no se traslapan y conservadora cuando las pruebas están muy correlacionadas.

## Definición

:::definicion[Corrección de Bonferroni]
Dadas $m$ pruebas con valores p $p_1, \dots, p_m$, se rechaza $H_{0,i}$ si
$$
p_i \le \frac{\alpha}{m}.
$$
Equivalentemente, se usa el **valor p ajustado** $\tilde{p}_i = \min(1,\ m\,p_i)$ y se rechaza si $\tilde{p}_i \le \alpha$.
:::

:::teorema[Control de la FWER]
Para cualquier dependencia entre las pruebas,
$$
\text{FWER} = P\Big(\bigcup_{i \in \mathcal{H}_0}\{p_i \le \alpha/m\}\Big) \le \sum_{i \in \mathcal{H}_0}\frac{\alpha}{m} = \frac{m_0}{m}\,\alpha \le \alpha.
$$
:::

:::nota[Qué significa cada símbolo]
- $m$: número de pruebas; $p_i$: valor p de la prueba $i$; $H_{0,i}$: su hipótesis nula.
- $\alpha$: FWER máxima deseada; $\tilde{p}_i$: valor p ajustado.
- $\mathcal{H}_0$: índices de las nulas verdaderas; $m_0$: su número; $\text{FWER}$: probabilidad de algún falso positivo.
:::

## Cómo usar la visualización

Familias de 20 pruebas, la mitad con un efecto real de 3 errores estándar. Cada prueba usa el umbral $0.05/20 = 0.0025$. Las lecturas muestran la FWER, la FDR y la potencia media por prueba con efecto.

Experimentos sugeridos:

1. Reproducir: la FWER queda por debajo de 0.05.
2. Cambiar a "Sin corrección": la potencia sube, pero la FWER se acerca a 0.40.
3. Subir las pruebas a 100 con Bonferroni: el umbral baja a 0.0005 y la potencia cae de forma visible.

## Ejemplo

Seis sucursales de una cadena de tiendas comparan sus ventas con la meta. Valores p: 0.004, 0.012, 0.020, 0.031, 0.18 y 0.47.

1. Umbral: $0.05/6 = 0.00833$.
2. Solo $0.004$ queda por debajo: se rechaza una hipótesis.
3. Valores p ajustados: 0.024, 0.072, 0.12, 0.186, 1 y 1. Solo el primero es menor que 0.05.
4. Sin corrección se habrían rechazado cuatro.

:::figura[Valores p ordenados de una familia de 20 pruebas: la recta de Bonferroni es horizontal en 0.0025 y solo los puntos por debajo se rechazan.]{componente="MultipleTestingGrid"}
```yaml
modo: ordenados
pruebas: 20
nulas: 0.6
efecto: 3
procedimiento: bonferroni
```
:::

## Propiedades

- **No requiere independencia:** se basa solo en la desigualdad de Boole.
- **Conservadora:** la FWER real es $\le m_0\alpha/m$, y con pruebas positivamente correlacionadas queda muy por debajo de $\alpha$.
- **Uniformemente dominada por Holm:** el procedimiento de Holm rechaza todo lo que rechaza Bonferroni y a veces más, con la misma garantía.
- **Sirve también para intervalos:** $m$ intervalos al nivel $1 - \alpha/m$ cubren simultáneamente con probabilidad al menos $1 - \alpha$.

:::figura[Cien pruebas con 10 % de efectos reales: Bonferroni controla la FWER pero la potencia media cae mucho.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 100
nulas: 0.9
efecto: 3
procedimiento: bonferroni
semilla: 21
```
:::

## Errores comunes

- **Multiplicar los valores p sin truncar en 1.** Un valor p ajustado nunca supera 1.
- **Elegir $m$ después de ver los datos.** El número de pruebas de la familia se fija antes; contar solo las "interesantes" anula la garantía.
- **Usarla con miles de pruebas exploratorias.** El umbral resulta tan pequeño que casi nada se detecta; ahí conviene controlar la FDR.

:::figura[Intervalos t con Bonferroni para las 6 comparaciones entre 4 grupos: valor crítico 2.79 en lugar de 2.03; la cobertura simultánea garantizada es de al menos 95 %, y en estos 200 experimentos fue de 94.5 %.]{componente="MultipleTestingGrid"}
```yaml
modo: simultaneos
grupos: 4
n: 10
metodo: bonferroni
```
:::

## Conexiones

Controla la [[tasa-de-error-por-familia]]. La mejoran el [[procedimiento-de-holm]], que usa los mismos ingredientes, y la [[correccion-de-sidak]] bajo independencia. Frente a muchas pruebas suele preferirse el [[procedimiento-de-benjamini-hochberg]].

## Formulario

:::formula[Regla de Bonferroni]
$$
p_i \le \frac{\alpha}{m}
$$

- $p_i$: valor p de la prueba $i$; $\alpha$: FWER deseada; $m$: número de pruebas.
:::

:::formula[Valor p ajustado]
$$
\tilde{p}_i = \min(1,\ m\,p_i)
$$

- $\tilde{p}_i$: valor p ajustado, que se compara con $\alpha$; $m$: número de pruebas; $p_i$: valor p original.
:::

:::formula[Cota de la FWER]
$$
\text{FWER} \le \frac{m_0}{m}\,\alpha
$$

- $\text{FWER}$: probabilidad de algún falso positivo; $m_0$: número de nulas verdaderas; $m$: número de pruebas; $\alpha$: nivel.
:::
