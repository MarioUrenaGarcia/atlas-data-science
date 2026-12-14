---
id: prueba-de-kruskal-wallis
titulo: Prueba de Kruskal-Wallis
titulo_en: Kruskal-Wallis test
alias:
  - ANOVA de rangos de un factor
  - prueba H
modulo: 6
submodulo: '6.6'
orden: 5
nivel: intermedio
prerrequisitos:
  - prueba-u-de-mann-whitney
etiquetas:
  - inferencia
  - no paramétrica
  - rangos
  - varios grupos
resumen: >
  Extiende Mann-Whitney a k grupos independientes: ordena todos los datos juntos y mide qué tanto se
  alejan los rangos promedio de cada grupo del rango promedio global; H se compara con una ji cuadrada.
formula: 'H = \frac{12}{N(N+1)} \sum_{j=1}^{k} \frac{R_j^2}{n_j} - 3(N+1)'
visualizacion:
  componente: RankTestLab
  parametros:
    modo: rangos
    grupos: 3
    n: 7
    efecto: 1.5
referencias:
  - clave: wasserman
  - clave: agresti
publicado: true
---

## Intuición

Con tres o más sucursales, la pregunta es si en alguna se espera distinto. Se juntan todas las esperas, se ordenan y cada cliente recibe su rango. Si las sucursales fueran iguales, el rango promedio de cada una rondaría el centro, $(N + 1)/2$; si en una se espera más, sus clientes tienen rangos altos y su promedio se separa.

El estadístico H suma esas separaciones al cuadrado, ponderadas por el tamaño de cada grupo, igual que el ANOVA suma las distancias de las medias de grupo a la media global. La diferencia es que trabaja con rangos: no supone normalidad, no se deja dominar por un valor extremo y, bajo la nula, su ley no depende de la distribución de los datos. Para tamaños moderados esa ley se aproxima con una ji cuadrada con $k - 1$ grados de libertad.

## Definición

:::definicion[Prueba de Kruskal-Wallis]
Sean $k$ muestras independientes de tamaños $n_1, \dots, n_k$, con distribuciones continuas $F_1, \dots, F_k$, y $N = \sum_j n_j$. Para $H_0: F_1 = \dots = F_k$ se asignan rangos de $1$ a $N$ a la muestra combinada y se calcula la suma de rangos $R_j$ de cada grupo. El estadístico es
$$
H = \frac{12}{N(N+1)} \sum_{j=1}^{k} n_j \Big(\bar{R}_j - \frac{N+1}{2}\Big)^2 = \frac{12}{N(N+1)} \sum_{j=1}^{k} \frac{R_j^2}{n_j} - 3(N+1),
$$
con $\bar{R}_j = R_j/n_j$. Bajo $H_0$ y con $n_j$ no muy pequeños, $H \approx \chi^2_{k-1}$, y el valor p es $P(\chi^2_{k-1} \ge H)$.
:::

:::nota[Qué significa cada símbolo]
- $k$: número de grupos; $n_j$: tamaño del grupo $j$; $N$: tamaño total; $F_j$: distribución del grupo $j$.
- $R_j$: suma de rangos del grupo $j$; $\bar{R}_j$: su rango promedio; $(N+1)/2$: rango promedio global.
- $H$: estadístico de Kruskal-Wallis; $\chi^2_{k-1}$: ji cuadrada con $k - 1$ grados de libertad.
:::

## Cómo usar la visualización

Cada fila superior es una sucursal y cada punto, un cliente con su espera en minutos. Las esperas bajan una por una a la recta de rangos, de la más corta a la más larga. Al terminar aparecen las sumas de rangos, el valor de H y su posición en la densidad ji cuadrada; el área roja es el valor p. Las lecturas comparan con el valor p del ANOVA.

Experimentos sugeridos:

1. Con diferencia 0, observar cómo los colores se mezclan en la recta de rangos y H queda en el cuerpo de la ji cuadrada.
2. Subir la diferencia: la última sucursal se concentra al final de la recta y H crece.
3. Activar el cliente de 60 minutos: el valor p del ANOVA cambia mucho más que el de Kruskal-Wallis.

## Ejemplo

Tres fertilizantes; rendimiento (kg por parcela): A: 12, 15, 11; B: 18, 16, 20; C: 14, 13, 17.

1. Orden de los 9 valores: 11 (A) 1, 12 (A) 2, 13 (C) 3, 14 (C) 4, 15 (A) 5, 16 (B) 6, 17 (C) 7, 18 (B) 8, 20 (B) 9.
2. Sumas de rangos: $R_A = 8$, $R_B = 23$, $R_C = 14$; total 45.
3. $\sum R_j^2/n_j = (64 + 529 + 196)/3 = 263$.
4. $H = \frac{12}{9 \cdot 10} \cdot 263 - 3 \cdot 10 = 35.07 - 30 = 5.07$.
5. Con 2 grados de libertad, $P(\chi^2_2 \ge 5.07) = e^{-5.07/2} = 0.079$. No se rechaza al 5 %, aunque B parece mejor; con 3 parcelas por grupo la evidencia es limitada.

:::figura[Tres sucursales con esperas crecientes: la última ocupa casi todos los rangos altos, H es grande y el área roja de la ji cuadrada con 2 grados de libertad es pequeña.]{componente="RankTestLab"}
```yaml
modo: rangos
grupos: 3
n: 7
efecto: 2.5
semilla: 4
```
:::

## Propiedades

- **Generaliza Mann-Whitney:** con $k = 2$, H es el cuadrado del estadístico estandarizado de Mann-Whitney.
- **Libre de distribución** bajo $H_0$; la ji cuadrada es una aproximación, y para grupos muy pequeños se usa la ley exacta por permutaciones.
- **Corrección por empates:** se divide H entre $1 - \sum_k (t_k^3 - t_k)/(N^3 - N)$.
- **Solo dice que algún grupo difiere.** Para saber cuáles se usan comparaciones por pares (Dunn) con un ajuste de comparaciones múltiples.

:::figura[Cinco sucursales iguales: los rangos se reparten entre todas y H cae en el cuerpo de la ji cuadrada con 4 grados de libertad.]{componente="RankTestLab"}
```yaml
modo: rangos
grupos: 5
n: 5
efecto: 0
```
:::

## Errores comunes

- **Interpretar un rechazo como "todos los grupos difieren".** Basta con que uno se distinga.
- **Usarla con mediciones repetidas** sobre los mismos sujetos; para eso es la prueba de Friedman.
- **Confiar en la ji cuadrada con grupos de 2 o 3 datos.** La aproximación es pobre; conviene la ley exacta.

:::figura[Tres sucursales con un cliente de 60 minutos: Kruskal-Wallis lo trata como un rango más, mientras el ANOVA se ve muy afectado.]{componente="RankTestLab"}
```yaml
modo: rangos
grupos: 3
n: 7
efecto: 1.5
atipico: true
```
:::

## Conexiones

Generaliza la [[prueba-u-de-mann-whitney]] a varios grupos y usa la [[distribucion-chi-cuadrada]] como referencia. Para diseños con bloques corresponde la [[prueba-de-friedman]]; para localizar diferencias se combinan comparaciones por pares con la [[correccion-de-bonferroni]] o el [[procedimiento-de-holm]].

## Formulario

:::formula[Estadístico H]
$$
H = \frac{12}{N(N+1)} \sum_{j=1}^{k} \frac{R_j^2}{n_j} - 3(N+1)
$$

- $H$: estadístico de Kruskal-Wallis; $N$: tamaño total; $k$: número de grupos; $R_j$: suma de rangos del grupo $j$; $n_j$: su tamaño.
:::

:::formula[Forma de dispersión de rangos promedio]
$$
H = \frac{12}{N(N+1)} \sum_{j=1}^{k} n_j\Big(\bar{R}_j - \frac{N+1}{2}\Big)^2
$$

- $\bar{R}_j = R_j/n_j$: rango promedio del grupo $j$; $(N+1)/2$: rango promedio global.
:::

:::formula[Valor p aproximado]
$$
p = P\big(\chi^2_{k-1} \ge H\big)
$$

- $\chi^2_{k-1}$: ji cuadrada con $k - 1$ grados de libertad; $p$: valor p.
:::

:::formula[Corrección por empates]
$$
H_c = \frac{H}{1 - \sum_k (t_k^3 - t_k)/(N^3 - N)}
$$

- $H_c$: estadístico corregido; $t_k$: tamaño del grupo de empates $k$.
:::
